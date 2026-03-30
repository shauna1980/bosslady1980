import os
import base64
import json
import logging
from typing import Dict, List, Any
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

logger = logging.getLogger(__name__)

# Role-specific detection configurations
ROLE_CONFIGS = {
    "homeowner": {
        "name": "Homeowner/Resident",
        "focus": "Complete property inventory for insurance, moving, or personal records",
        "detect": ["furniture", "appliances", "electronics", "decor", "personal_items", "fixtures", "lighting"],
        "details": ["condition", "brand", "age", "value", "material", "color", "size"],
        "ignore": []
    },
    "estimator": {
        "name": "Property Estimator",
        "focus": "Property value assessment and marketable features",
        "detect": ["appliances", "fixtures", "upgrades", "finishes", "flooring", "countertops", "cabinets"],
        "details": ["condition", "quality_tier", "brand", "age", "value_category", "market_appeal"],
        "ignore": ["personal_decor", "temporary_items"]
    },
    "architect": {
        "name": "Architect",
        "focus": "Spatial design, architectural features, and aesthetic elements",
        "detect": ["walls", "windows", "doors", "ceiling", "architectural_details", "built_ins", "spatial_layout"],
        "details": ["dimensions", "materials", "style", "proportions", "design_era", "architectural_features"],
        "ignore": ["furniture", "personal_items", "temporary_decor"]
    },
    "builder": {
        "name": "Construction Worker/Builder",
        "focus": "Construction specifications and infrastructure",
        "detect": ["walls", "windows", "doors", "outlets", "switches", "lights", "hvac_vents", "structural_elements"],
        "details": ["square_footage", "dimensions", "material", "location", "quantity", "electrical", "plumbing"],
        "ignore": ["furniture", "decor", "appliances", "personal_items"]
    },
    "zoning": {
        "name": "Zoning Agent/Inspector",
        "focus": "Code compliance and regulatory requirements",
        "detect": ["room_dimensions", "egress_points", "windows", "doors", "smoke_detectors", "safety_features"],
        "details": ["square_footage", "ceiling_height", "window_sizes", "door_widths", "code_compliance"],
        "ignore": ["furniture", "decor", "personal_items", "appliances"]
    }
}


def get_role_prompt(role: str) -> str:
    """Generate role-specific analysis prompt"""
    
    config = ROLE_CONFIGS.get(role, ROLE_CONFIGS["homeowner"])
    
    if role == "homeowner":
        return """You are analyzing this space as a HOMEOWNER/RESIDENT would need for comprehensive property documentation.

DETECT AND CATALOG:
- ALL furniture (sofas, chairs, tables, beds, dressers, etc.)
- ALL appliances (refrigerator, stove, microwave, washer, dryer, etc.)
- ALL electronics (TV, computer, gaming systems, speakers, etc.)
- ALL fixtures (sinks, faucets, toilets, lighting, mirrors, etc.)
- ALL decor (artwork, plants, rugs, curtains, picture frames, etc.)
- Personal items of value

For EACH item provide:
- Specific name (e.g., "Samsung Stainless Steel Refrigerator")
- Condition (EXCELLENT/GOOD/FAIR/WORN/DAMAGED)
- Brand if visible
- Estimated age and value category
- Material and color
- Size estimate
- Any damage or notable features
- Bounding box coordinates"""

    elif role == "estimator":
        return """You are analyzing this space as a PROPERTY ESTIMATOR for value assessment and market appeal.

DETECT AND ASSESS:
- High-value appliances and their condition
- Quality of fixtures and finishes
- Countertops, cabinets, and built-ins
- Flooring type and condition
- Window treatments and quality
- Lighting fixtures
- Upgrades and modern features

For EACH significant item provide:
- Item name and quality tier (BUDGET/MID-RANGE/HIGH-END/LUXURY)
- Current condition affecting value
- Estimated age and depreciation
- Brand/manufacturer if premium
- Market appeal factors
- Replacement cost estimate category
- Bounding box coordinates

IGNORE: Personal decor, temporary items, furniture (unless built-in)"""

    elif role == "architect":
        return """You are analyzing this space as an ARCHITECT studying spatial design and architectural features.

DETECT AND DOCUMENT:
- Wall configurations and room geometry
- Window types, sizes, and placement
- Door styles and locations
- Ceiling height and treatments
- Architectural details (crown molding, wainscoting, columns, etc.)
- Built-in features (shelving, cabinetry, niches, etc.)
- Spatial flow and proportions
- Design style and era

For EACH architectural element provide:
- Element name and architectural style
- Approximate dimensions (length, width, height)
- Material and finish
- Design era/style (Modern, Traditional, Contemporary, etc.)
- Proportion relationship to room
- Notable design features
- Bounding box coordinates

IGNORE: Furniture, personal items, temporary decor, small appliances"""

    elif role == "builder":
        return """You are analyzing this space as a CONSTRUCTION WORKER/BUILDER for renovation or addition work.

DETECT AND MEASURE:
- Room dimensions (square footage calculation)
- Wall locations and type (load-bearing indicators)
- Window count, sizes, and locations
- Door count, sizes, and swing direction
- Electrical outlets and switch locations
- Light fixture locations and types
- HVAC vents and returns
- Plumbing fixtures
- Ceiling height
- Flooring type

For EACH structural/utility element provide:
- Element type and quantity
- Precise location (distance from corners/walls)
- Dimensions in feet/inches
- Material type
- Current condition
- Any structural concerns
- Bounding box coordinates

IGNORE: Furniture, decor, appliances, personal items, artwork
FOCUS: Infrastructure, utilities, structural elements, measurements"""

    elif role == "zoning":
        return """You are analyzing this space as a ZONING AGENT/INSPECTOR for code compliance.

DETECT AND VERIFY:
- Room dimensions (square footage for minimum room size requirements)
- Ceiling height (code minimum verification)
- Window sizes and egress compliance
- Door widths (accessibility requirements)
- Smoke detector presence and locations
- Carbon monoxide detector presence
- Egress windows in bedrooms
- Handrail presence on stairs
- Electrical outlet spacing
- GFCI outlet locations (if kitchen/bathroom)

For EACH code-relevant element provide:
- Element type and code requirement
- Measured dimensions
- Compliance status (if determinable)
- Location and quantity
- Any visible violations or concerns
- Bounding box coordinates

IGNORE: Furniture, decor, personal items, appliances, aesthetics
FOCUS: Code compliance, safety features, required dimensions"""

    return ROLE_CONFIGS["homeowner"]["prompt"]


async def analyze_frame_by_role(image_path: str, role: str = "homeowner") -> Dict[str, Any]:
    """
    Analyze frame based on user role/perspective.
    
    Args:
        image_path: Path to frame image
        role: User role (homeowner/estimator/architect/builder/zoning)
    
    Returns:
        Role-specific analysis results
    """
    
    try:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY environment variable not set")
        
        with open(image_path, "rb") as image_file:
            image_data = base64.standard_b64encode(image_file.read()).decode("utf-8")
        
        role_config = ROLE_CONFIGS.get(role, ROLE_CONFIGS["homeowner"])
        role_prompt = get_role_prompt(role)
        
        full_prompt = f"""{role_prompt}

Format your response as JSON:
{{
    "items": [
        {{
            "name": "item name",
            "category": "category",
            "details": {{}},
            "bounding_box": {{"x": 0, "y": 0, "width": 0, "height": 0}},
            "role_specific_notes": "any role-specific observations",
            "confidence": 0.9
        }}
    ],
    "room_analysis": {{
        "room_type": "kitchen/bedroom/etc",
        "role_perspective": "{role_config['name']}",
        "key_findings": "summary of important findings for this role"
    }},
    "total_items_detected": 0,
    "analysis_confidence": 0.85
}}

Be thorough within the role's scope. Provide detailed, actionable information."""
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"role_analysis_{role}",
            system_message=f"You are analyzing property from the perspective of a {role_config['name']}."
        )
        
        user_message = UserMessage(
            text=full_prompt,
            file_contents=[ImageContent(image_data)]
        )
        
        response_text = await chat.send_message(user_message)
        
        try:
            analysis = json.loads(response_text)
            analysis["user_role"] = role
            analysis["role_config"] = role_config
        except json.JSONDecodeError:
            start_idx = response_text.find('{')
            end_idx = response_text.rfind('}') + 1
            if start_idx != -1 and end_idx > start_idx:
                analysis = json.loads(response_text[start_idx:end_idx])
                analysis["user_role"] = role
                analysis["role_config"] = role_config
            else:
                logger.error(f"Failed to parse response: {response_text}")
                analysis = {
                    "items": [],
                    "room_analysis": {
                        "room_type": "unknown",
                        "role_perspective": role_config["name"],
                        "key_findings": "Failed to parse analysis"
                    },
                    "total_items_detected": 0,
                    "analysis_confidence": 0.0,
                    "user_role": role
                }
        
        return analysis
    
    except Exception as e:
        logger.error(f"Error in role-based analysis: {str(e)}")
        return {
            "items": [],
            "room_analysis": {
                "room_type": "unknown",
                "role_perspective": role,
                "key_findings": f"Error: {str(e)}"
            },
            "total_items_detected": 0,
            "analysis_confidence": 0.0,
            "error": str(e),
            "user_role": role
        }
