import os
import base64
import json
import logging
from typing import Dict, List, Any
from openai import OpenAI

logger = logging.getLogger(__name__)

def get_openai_client():
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        raise ValueError("OPENAI_API_KEY environment variable not set")
    return OpenAI(api_key=api_key)

CONSTRUCTION_TAXONOMY = {
    "STRUCTURAL": ["beam", "column", "wall", "foundation", "rebar", "plate", "joist", "truss"],
    "MEP": ["electrical", "plumbing", "HVAC", "ductwork", "conduit", "pipe", "cable", "panel"],
    "ENVELOPE": ["insulation", "membrane", "drywall", "brick", "sheathing", "siding", "roofing"],
    "DOORS_WINDOWS": ["door", "window", "frame", "glass", "hardware", "skylight"],
    "FINISHES": ["flooring", "ceiling", "paint", "trim", "millwork", "tile"]
}

MATERIAL_TYPES = [
    "concrete", "steel", "wood", "brick", "drywall", "glass", 
    "insulation", "aluminum", "copper", "pvc", "metal", "composite"
]

def analyze_construction_frame(image_path: str) -> Dict[str, Any]:
    """
    Analyze a construction frame for components and materials using GPT-5.2 Vision.
    
    Args:
        image_path: Path to the frame image
    
    Returns:
        Dictionary containing detected components and materials
    """
    
    try:
        client = get_openai_client()
        
        with open(image_path, "rb") as image_file:
            image_data = base64.standard_b64encode(image_file.read()).decode("utf-8")
        
        prompt = f"""You are an expert construction inspector analyzing a construction site photograph.

Your task is to identify and classify all visible construction components and materials.

Component taxonomy:
{json.dumps(CONSTRUCTION_TAXONOMY, indent=2)}

Material types: {', '.join(MATERIAL_TYPES)}

For each identified component, provide:
1. Component name (must match taxonomy)
2. Category (STRUCTURAL, MEP, ENVELOPE, DOORS_WINDOWS, or FINISHES)
3. Material (from material types list)
4. Visible condition (GOOD, FAIR, NEEDS_REPAIR, DAMAGE)
5. Confidence score (0.0 to 1.0)
6. Bounding box location (x, y, width, height as percentages 0-100)
7. Visual characteristics that enabled identification
8. Estimated dimensions (width and height in inches if possible)

Format your response as JSON with this structure:
{{
    "components": [
        {{
            "name": "beam",
            "category": "STRUCTURAL",
            "material": "steel",
            "condition": "GOOD",
            "confidence": 0.95,
            "bounding_box": {{"x": 10, "y": 20, "width": 30, "height": 5}},
            "characteristics": "Steel I-beam, silvery color, horizontal orientation",
            "estimated_width_inches": 12,
            "estimated_height_inches": 8
        }}
    ],
    "scene_description": "Brief description of overall construction stage and environment",
    "analysis_confidence": 0.85
}}

Provide comprehensive analysis of ALL visible structural elements, MEP systems, and building components."""
        
        response = client.chat.completions.create(
            model="gpt-4o",  # Using gpt-4o as it supports vision
            max_tokens=3000,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{image_data}",
                                "detail": "high"
                            }
                        },
                        {
                            "type": "text",
                            "text": prompt
                        }
                    ],
                }
            ],
            temperature=0.3
        )
        
        response_text = response.choices[0].message.content
        
        try:
            analysis = json.loads(response_text)
        except json.JSONDecodeError:
            start_idx = response_text.find('{')
            end_idx = response_text.rfind('}') + 1
            if start_idx != -1 and end_idx > start_idx:
                analysis = json.loads(response_text[start_idx:end_idx])
            else:
                logger.error(f"Failed to parse GPT-5.2 response: {response_text}")
                analysis = {
                    "components": [],
                    "scene_description": "Failed to parse analysis",
                    "analysis_confidence": 0.0
                }
        
        return analysis
    
    except Exception as e:
        logger.error(f"Error analyzing frame: {str(e)}")
        return {
            "components": [],
            "scene_description": f"Error: {str(e)}",
            "analysis_confidence": 0.0,
            "error": str(e)
        }

def aggregate_frame_analyses(frame_analyses: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Aggregate component identifications from multiple frames.
    
    Args:
        frame_analyses: List of analysis results from individual frames
    
    Returns:
        Aggregated component findings with occurrence frequency
    """
    
    component_counts = {}
    material_counts = {}
    
    for analysis in frame_analyses:
        if "components" not in analysis:
            continue
        
        for component in analysis["components"]:
            comp_name = component.get("name", "unknown")
            comp_key = f"{comp_name}_{component.get('category', 'unknown')}"
            
            component_counts[comp_key] = component_counts.get(comp_key, 0) + 1
            
            material = component.get("material", "unknown")
            material_counts[material] = material_counts.get(material, 0) + 1
    
    total_frames = len(frame_analyses)
    
    component_summary = [
        {
            "component": comp_key,
            "occurrences": count,
            "occurrence_rate": count / total_frames if total_frames > 0 else 0
        }
        for comp_key, count in component_counts.items()
    ]
    
    material_summary = [
        {
            "material": material,
            "count": count,
            "percentage": (count / sum(material_counts.values()) * 100) if material_counts else 0
        }
        for material, count in material_counts.items()
    ]
    
    return {
        "total_frames_analyzed": total_frames,
        "unique_components": len(component_counts),
        "components": component_summary,
        "materials": material_summary
    }