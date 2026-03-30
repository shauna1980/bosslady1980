import os
import base64
import json
import logging
from typing import Dict, List, Any
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

logger = logging.getLogger(__name__)

# Comprehensive property inventory taxonomy
PROPERTY_TAXONOMY = {
    "FURNITURE": ["sofa", "chair", "table", "desk", "bed", "dresser", "cabinet", "shelf", "bookcase", "ottoman", "bench", "stool"],
    "APPLIANCES": ["refrigerator", "stove", "oven", "microwave", "dishwasher", "washer", "dryer", "freezer", "range", "cooktop"],
    "ELECTRONICS": ["tv", "computer", "laptop", "monitor", "printer", "speaker", "router", "gaming console", "stereo"],
    "LIGHTING": ["chandelier", "ceiling light", "lamp", "floor lamp", "table lamp", "wall sconce", "pendant light", "recessed light"],
    "FIXTURES": ["sink", "faucet", "toilet", "bathtub", "shower", "vanity", "mirror", "towel rack", "cabinet hardware"],
    "DECOR": ["artwork", "painting", "picture frame", "clock", "vase", "plant", "sculpture", "rug", "curtains", "blinds"],
    "STRUCTURAL": ["door", "window", "wall", "ceiling", "floor", "stairs", "railing", "column", "beam", "fireplace"],
    "STORAGE": ["closet", "pantry", "shelving unit", "storage box", "basket", "organizer", "wardrobe"],
    "KITCHEN": ["countertop", "island", "backsplash", "sink", "cabinet", "drawer", "cutting board", "knife block"],
    "HVAC": ["AC unit", "heater", "thermostat", "vent", "radiator", "fan", "air purifier"],
    "SECURITY": ["camera", "alarm", "sensor", "lock", "doorbell", "safe"],
    "OUTDOOR": ["patio furniture", "grill", "planter", "mailbox", "door mat", "outdoor lighting"]
}

async def analyze_property_frame(image_path: str, include_all_items: bool = True) -> Dict[str, Any]:
    """
    Comprehensive property analysis - detects ALL items in residential/commercial spaces.
    
    Args:
        image_path: Path to the frame image
        include_all_items: If True, detects every visible item (furniture, decor, appliances, etc.)
    
    Returns:
        Dictionary containing all detected items with detailed information
    """
    
    try:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY environment variable not set")
        
        with open(image_path, "rb") as image_file:
            image_data = base64.standard_b64encode(image_file.read()).decode("utf-8")
        
        prompt = f"""You are a professional property inspector analyzing a residential or commercial property photograph for comprehensive inventory documentation.

Your task is to identify and catalog EVERY visible item, object, and fixture in this image.

Property inventory taxonomy:
{json.dumps(PROPERTY_TAXONOMY, indent=2)}

For EACH visible item (furniture, appliances, electronics, fixtures, decor, etc.), provide:
1. Item name (be specific: "leather sectional sofa" not just "sofa")
2. Category (from taxonomy above)
3. Condition (EXCELLENT, GOOD, FAIR, WORN, DAMAGED)
4. Material/finish (e.g., "stainless steel", "oak wood", "leather", "fabric")
5. Color/finish details
6. Estimated age/era (NEW, RECENT, MODERATE, VINTAGE, ANTIQUE)
7. Brand/manufacturer if visible
8. Approximate size (SMALL, MEDIUM, LARGE, or dimensions if clear)
9. Bounding box location (x, y, width, height as percentages 0-100)
10. Notable features or damage
11. Estimated value category (BUDGET, MID-RANGE, HIGH-END, LUXURY)
12. Confidence score (0.0 to 1.0)

Format your response as JSON:
{{
    "items": [
        {{
            "name": "Stainless Steel French Door Refrigerator",
            "category": "APPLIANCES",
            "condition": "GOOD",
            "material": "stainless steel",
            "color": "silver/stainless",
            "age": "RECENT",
            "brand": "Samsung" (if visible, otherwise null),
            "size": "LARGE",
            "bounding_box": {{"x": 10, "y": 20, "width": 15, "height": 30}},
            "features": "Ice maker, water dispenser, French doors",
            "damage": "Minor scratches on door handle",
            "value_category": "MID-RANGE",
            "confidence": 0.95
        }}
    ],
    "room_type": "kitchen/living room/bedroom/etc.",
    "room_description": "Brief description of the space and overall condition",
    "total_items_detected": 15,
    "analysis_confidence": 0.85
}}

Be thorough - identify EVERYTHING visible including small items like picture frames, plants, remote controls, etc."""
        
        chat = LlmChat(
            api_key=api_key,
            session_id="property_inventory",
            system_message="You are an expert property inventory specialist and appraiser."
        )
        
        user_message = UserMessage(
            text=prompt,
            file_contents=[ImageContent(image_data)]
        )
        
        response_text = await chat.send_message(user_message)
        
        try:
            analysis = json.loads(response_text)
        except json.JSONDecodeError:
            start_idx = response_text.find('{')
            end_idx = response_text.rfind('}') + 1
            if start_idx != -1 and end_idx > start_idx:
                analysis = json.loads(response_text[start_idx:end_idx])
            else:
                logger.error(f"Failed to parse response: {response_text}")
                analysis = {
                    "items": [],
                    "room_type": "unknown",
                    "room_description": "Failed to parse analysis",
                    "total_items_detected": 0,
                    "analysis_confidence": 0.0
                }
        
        return analysis
    
    except Exception as e:
        logger.error(f"Error analyzing property frame: {str(e)}")
        return {
            "items": [],
            "room_type": "unknown",
            "room_description": f"Error: {str(e)}",
            "total_items_detected": 0,
            "analysis_confidence": 0.0,
            "error": str(e)
        }