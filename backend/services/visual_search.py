import os
import base64
import logging
from typing import Dict, List, Any
from google.cloud import vision
from google.oauth2 import service_account
import json

logger = logging.getLogger(__name__)

class VisualSearchService:
    """
    Visual search service using Google Cloud Vision API.
    Finds similar products and provides identification for unknown items.
    """
    
    def __init__(self):
        # For now, we'll use a fallback approach without requiring GCP credentials
        self.use_gcp = False
        try:
            credentials_json = os.environ.get("GOOGLE_CLOUD_CREDENTIALS_JSON")
            if credentials_json:
                credentials = service_account.Credentials.from_service_account_info(
                    json.loads(credentials_json)
                )
                self.client = vision.ImageAnnotatorClient(credentials=credentials)
                self.use_gcp = True
        except Exception as e:
            logger.warning(f"Google Cloud Vision not configured: {str(e)}")
            self.use_gcp = False
    
    async def search_similar_items(self, image_path: str, item_description: str = None) -> Dict[str, Any]:
        """
        Search for similar construction items using visual search.
        """
        try:
            if self.use_gcp:
                return await self._search_with_gcp(image_path)
            else:
                return await self._search_with_llm_fallback(image_path, item_description)
        
        except Exception as e:
            logger.error(f"Visual search failed: {str(e)}")
            return {
                "suggestions": [],
                "error": str(e)
            }
    
    async def _search_with_gcp(self, image_path: str) -> Dict[str, Any]:
        """
        Search using Google Cloud Vision API.
        """
        with open(image_path, "rb") as image_file:
            content = image_file.read()
        
        image = vision.Image(content=content)
        
        # Perform label detection
        response = self.client.label_detection(image=image)
        labels = response.label_annotations
        
        # Perform object detection
        objects_response = self.client.object_localization(image=image)
        objects = objects_response.localized_object_annotations
        
        # Web detection for similar images
        web_response = self.client.web_detection(image=image)
        web_entities = web_response.web_detection.web_entities
        
        suggestions = []
        
        # Combine results
        for entity in web_entities[:3]:
            suggestions.append({
                "name": entity.description,
                "confidence": entity.score,
                "source": "web_entity"
            })
        
        for obj in objects[:3]:
            suggestions.append({
                "name": obj.name,
                "confidence": obj.score,
                "source": "object_detection"
            })
        
        return {
            "suggestions": suggestions,
            "method": "google_cloud_vision",
            "labels": [label.description for label in labels[:5]]
        }
    
    async def _search_with_llm_fallback(self, image_path: str, item_description: str = None) -> Dict[str, Any]:
        """
        Fallback search using LLM-based visual understanding.
        """
        from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
        
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            return {"suggestions": [], "error": "No API key available"}
        
        with open(image_path, "rb") as image_file:
            image_data = base64.standard_b64encode(image_file.read()).decode("utf-8")
        
        prompt = f"""Analyze this construction item/component and provide:
1. Most likely identification (what is this item?)
2. Top 3 alternative possibilities
3. Material type
4. Common uses in construction
5. Confidence level (0-1)

Context: {item_description if item_description else 'No description provided'}

Respond in JSON format:
{{
    "primary_identification": "item name",
    "alternatives": ["option1", "option2", "option3"],
    "material": "material type",
    "uses": "common construction uses",
    "confidence": 0.85
}}"""
        
        chat = LlmChat(
            api_key=api_key,
            session_id="visual_search",
            system_message="You are a construction materials and components identification expert."
        )
        
        user_message = UserMessage(
            text=prompt,
            file_contents=[ImageContent(image_data)]
        )
        
        response_text = await chat.send_message(user_message)
        
        try:
            result = json.loads(response_text)
            suggestions = [
                {
                    "name": result.get("primary_identification", "Unknown"),
                    "confidence": result.get("confidence", 0.5),
                    "source": "llm_visual_analysis",
                    "material": result.get("material"),
                    "uses": result.get("uses")
                }
            ]
            
            for alt in result.get("alternatives", []):
                suggestions.append({
                    "name": alt,
                    "confidence": 0.6,
                    "source": "llm_alternative"
                })
            
            return {
                "suggestions": suggestions,
                "method": "llm_fallback"
            }
        
        except json.JSONDecodeError:
            return {
                "suggestions": [{"name": "Unknown Item", "confidence": 0.3}],
                "error": "Failed to parse response"
            }


async def identify_unknown_item(image_path: str, user_description: str = None) -> Dict[str, Any]:
    """
    Identify an unknown item using visual search.
    Returns suggestions for user confirmation.
    """
    search_service = VisualSearchService()
    result = await search_service.search_similar_items(image_path, user_description)
    
    return result