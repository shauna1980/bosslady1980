import os
import base64
import json
import logging
from typing import Dict, Any
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

logger = logging.getLogger(__name__)

async def analyze_fixture_details(image_path: str, fixture_type: str = "faucet") -> Dict[str, Any]:
    """
    Analyze a plumbing fixture in extreme detail for replacement planning.
    
    Args:
        image_path: Path to fixture image
        fixture_type: Type of fixture (faucet, toilet, sink, etc.)
    
    Returns:
        Detailed fixture specifications
    """
    
    try:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY not set")
        
        with open(image_path, "rb") as image_file:
            image_data = base64.standard_b64encode(image_file.read()).decode("utf-8")
        
        prompt = f"""You are a plumbing expert analyzing a {fixture_type} for replacement planning.

Provide EXTREMELY DETAILED specifications that someone would need to buy a compatible replacement:

1. **Brand & Model** (if visible on fixture)
2. **Configuration Type**:
   - For faucets: Single-hole, 3-hole (4" centers), 3-hole (8" centers), wall-mount, etc.
   - For sinks: Undermount, drop-in, vessel, pedestal, etc.
3. **Mounting Details**:
   - Deck-mount, wall-mount, countertop
   - Number of mounting holes
   - Hole spacing in inches (CRITICAL for compatibility)
4. **Dimensions**:
   - Spout reach (from center to tip)
   - Spout height
   - Overall width
   - Deck plate size if present
   - Sink depth if visible
5. **Handle Configuration**:
   - Single handle, dual handle, separate handles
   - Handle style (lever, knob, cross-handle)
6. **Connection Type**:
   - Hot/cold inlet locations
   - Valve type if visible
   - Supply line connections
7. **Special Features**:
   - Pull-down/pull-out spray
   - Side spray
   - Soap dispenser
   - Water filtration
8. **Finish** (important for matching)
9. **Current Condition**
10. **Deck/Counter Thickness** (if determinable)

Format as JSON:
{{
    "brand": "Moen/Delta/Kohler/etc or Unknown",
    "type": "{fixture_type}",
    "configuration": "single-hole/3-hole 4\" centers/etc",
    "mounting_type": "deck-mount/wall-mount",
    "number_of_holes": 1-4,
    "hole_spacing": "4\" or 8\" or null",
    "dimensions": {{
        "spout_reach": "inches",
        "spout_height": "inches",
        "overall_width": "inches"
    }},
    "handle_config": "single lever/dual handle/etc",
    "handle_style": "lever/knob/cross",
    "connections": {{
        "hot_inlet": "location",
        "cold_inlet": "location",
        "supply_lines": "flexible/copper"
    }},
    "features": ["pull-down spray", "etc"],
    "finish": "chrome/brushed nickel/etc",
    "condition": "GOOD/FAIR/WORN",
    "deck_thickness_min": "inches or null",
    "deck_thickness_max": "inches or null",
    "critical_measurements": {{
        "must_match": ["hole_spacing", "mounting_holes"],
        "flexible": ["spout_height", "finish"]
    }},
    "confidence": 0.9
}}

Be PRECISE with measurements - they determine compatibility!"""
        
        chat = LlmChat(
            api_key=api_key,
            session_id="fixture_analysis",
            system_message="You are an expert plumber specializing in fixture replacement compatibility."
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
                logger.error(f"Failed to parse: {response_text}")
                analysis = {"error": "Failed to parse response"}
        
        return analysis
    
    except Exception as e:
        logger.error(f"Fixture analysis error: {str(e)}")
        return {"error": str(e)}


async def check_replacement_compatibility(
    current_fixture: Dict[str, Any],
    replacement_image_path: str
) -> Dict[str, Any]:
    """
    Compare current fixture with potential replacement to determine compatibility.
    
    Args:
        current_fixture: Specifications of current fixture
        replacement_image_path: Path to image of potential replacement
    
    Returns:
        Compatibility report with detailed checks
    """
    
    try:
        # Analyze the replacement fixture
        replacement_fixture = await analyze_fixture_details(replacement_image_path, current_fixture.get("type", "faucet"))
        
        # Perform compatibility checks
        checks = []
        overall_compatible = True
        needs_adapter = False
        
        # Check 1: Hole Configuration
        if current_fixture.get("number_of_holes") and replacement_fixture.get("number_of_holes"):
            if current_fixture["number_of_holes"] == replacement_fixture["number_of_holes"]:
                checks.append({
                    "name": "Hole Count",
                    "status": "compatible",
                    "details": f"Both use {current_fixture['number_of_holes']} holes",
                    "recommendation": None
                })
            else:
                overall_compatible = False
                checks.append({
                    "name": "Hole Count",
                    "status": "incompatible",
                    "details": f"Current has {current_fixture['number_of_holes']} holes, replacement needs {replacement_fixture['number_of_holes']} holes",
                    "recommendation": "You would need to drill additional holes or use a deck plate adapter"
                })
        
        # Check 2: Hole Spacing
        if current_fixture.get("hole_spacing") and replacement_fixture.get("hole_spacing"):
            if current_fixture["hole_spacing"] == replacement_fixture["hole_spacing"]:
                checks.append({
                    "name": "Hole Spacing",
                    "status": "compatible",
                    "details": f"Both use {current_fixture['hole_spacing']} spacing",
                    "recommendation": None
                })
            else:
                overall_compatible = False
                checks.append({
                    "name": "Hole Spacing",
                    "status": "incompatible",
                    "details": f"Current is {current_fixture['hole_spacing']}, replacement is {replacement_fixture['hole_spacing']}",
                    "recommendation": "Spacing mismatch - this will NOT fit without modification"
                })
        
        # Check 3: Mounting Type
        if current_fixture.get("mounting_type") and replacement_fixture.get("mounting_type"):
            if current_fixture["mounting_type"] == replacement_fixture["mounting_type"]:
                checks.append({
                    "name": "Mounting Type",
                    "status": "compatible",
                    "details": f"Both are {current_fixture['mounting_type']}",
                    "recommendation": None
                })
            else:
                overall_compatible = False
                checks.append({
                    "name": "Mounting Type",
                    "status": "incompatible",
                    "details": f"Current is {current_fixture['mounting_type']}, replacement is {replacement_fixture['mounting_type']}",
                    "recommendation": "Different mounting types - will require significant modification"
                })
        
        # Check 4: Deck Thickness
        if current_fixture.get("deck_thickness_max") and replacement_fixture.get("deck_thickness_min"):
            if float(current_fixture["deck_thickness_max"]) >= float(replacement_fixture["deck_thickness_min"]):
                checks.append({
                    "name": "Deck Thickness",
                    "status": "compatible",
                    "details": "Replacement will fit your counter/sink thickness",
                    "recommendation": None
                })
            else:
                needs_adapter = True
                checks.append({
                    "name": "Deck Thickness",
                    "status": "needs_adapter",
                    "details": "Counter may be too thin for this faucet",
                    "recommendation": "May need mounting hardware extension"
                })
        
        # Check 5: Handle Configuration Compatibility
        checks.append({
            "name": "Handle Style",
            "status": "compatible",
            "details": f"Replacement uses {replacement_fixture.get('handle_config', 'unknown')} - cosmetic preference only",
            "recommendation": "This doesn't affect installation compatibility"
        })
        
        # Determine overall status
        if overall_compatible and not needs_adapter:
            status = "compatible"
            summary = "✓ This replacement will work perfectly! All critical dimensions match."
        elif overall_compatible and needs_adapter:
            status = "needs_adapter"
            summary = "⚠ This replacement will work with minor modifications or adapters."
        else:
            status = "incompatible"
            summary = "✗ This replacement will NOT fit without major modifications. Look for a different option."
        
        # Build required items list
        required_items = ["Adjustable wrench", "Plumber's putty or silicone", "Teflon tape"]
        if needs_adapter:
            required_items.append("Deck plate adapter or mounting extensions")
        if replacement_fixture.get("features"):
            if "pull-down spray" in replacement_fixture["features"]:
                required_items.append("Ensure adequate under-sink clearance")
        
        return {
            "overall_compatibility": status,
            "summary": summary,
            "current_fixture": current_fixture,
            "replacement_fixture": replacement_fixture,
            "checks": checks,
            "required_items": required_items,
            "can_proceed": overall_compatible
        }
    
    except Exception as e:
        logger.error(f"Compatibility check error: {str(e)}")
        return {
            "overall_compatibility": "unknown",
            "summary": f"Error analyzing compatibility: {str(e)}",
            "checks": [],
            "error": str(e)
        }
