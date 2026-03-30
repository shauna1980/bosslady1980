import os
import logging
import aiohttp
from typing import Dict, Any, List
import json

logger = logging.getLogger(__name__)

# Common GIS API endpoints (examples - would need API keys for production)
GIS_SOURCES = {
    "municipal": {
        "name": "Municipal GIS Portal",
        "description": "City/County geographic information system"
    },
    "usgs": {
        "name": "USGS National Map",
        "description": "US Geological Survey utility data"
    },
    "state_gis": {
        "name": "State GIS Database",
        "description": "State-level infrastructure mapping"
    },
    "utility_companies": {
        "name": "Utility Company Records",
        "description": "Direct utility provider data"
    }
}

async def lookup_property_utilities(address: str, project_context: Dict = None) -> Dict[str, Any]:
    """
    Query government/municipal databases for utility line locations.
    
    Args:
        address: Property address
        project_context: Project details to generate specific warnings
    
    Returns:
        Utility location data with safety warnings
    """
    
    try:
        # In production, this would query actual GIS APIs
        # For now, return simulated data structure
        
        # Simulate API calls to multiple sources
        utilities_found = await _query_utility_databases(address)
        
        # Generate project-specific warnings if context provided
        warnings = []
        if project_context:
            warnings = _generate_project_warnings(utilities_found, project_context)
        
        return {
            "address": address,
            "parcel_id": "12-345-678-90",  # Would come from county assessor
            "data_source": "Municipal GIS + County Records + Utility Maps",
            "last_updated": "2024-12-15",
            "utilities_found": len(utilities_found),
            "utilities": utilities_found,
            "project_warnings": warnings,
            "call_811_required": True,
            "call_811_info": {
                "phone": "811",
                "website": "call811.com",
                "advance_notice": "2-3 business days",
                "service_cost": "FREE",
                "coverage": "All 50 states"
            },
            "map_image": None,  # Would generate utility overlay map
            "legal_notice": "This data is approximate. Call 811 for exact utility locations. Failure to call 811 before digging may result in injury, property damage, service disruption, and fines up to $50,000."
        }
    
    except Exception as e:
        logger.error(f"Utility lookup error: {str(e)}")
        return {
            "error": str(e),
            "utilities_found": 0,
            "call_811_required": True
        }


async def _query_utility_databases(address: str) -> List[Dict[str, Any]]:
    """Query multiple utility databases (simulated for demo)"""
    
    # In production, would make real API calls to:
    # - Municipal GIS portals
    # - County assessor databases
    # - State infrastructure databases
    # - Utility company APIs
    
    # Return simulated utility data
    return [
        {
            "type": "water",
            "location": "Running parallel to street, 8ft from property line",
            "depth": "4 feet",
            "distance_from_property": "8 ft from front property line",
            "material": "6-inch copper main",
            "owner": "City Water Department",
            "easement": "10ft utility easement along front property line",
            "installation_date": "1998",
            "last_inspected": "2023"
        },
        {
            "type": "sewer",
            "location": "Under front yard, connecting to street main",
            "depth": "5 feet",
            "distance_from_property": "Runs diagonally across front yard",
            "material": "6-inch PVC",
            "owner": "City Sewer District",
            "easement": "Shared with water line",
            "installation_date": "1998"
        },
        {
            "type": "gas",
            "location": "Along street, with service line to house at east side",
            "depth": "24 inches",
            "distance_from_property": "Service line enters at east side of house",
            "material": "1-inch steel pipe",
            "owner": "Natural Gas Company",
            "easement": "5ft easement",
            "installation_date": "1995",
            "last_inspected": "2024",
            "warning": "HIGH PRESSURE - EXTREME DANGER IF HIT"
        },
        {
            "type": "electric",
            "location": "Underground service from street pole to meter on west side",
            "depth": "18-24 inches",
            "distance_from_property": "Enters at west side of house",
            "material": "Buried conduit with 200amp service",
            "owner": "Power Company",
            "voltage": "240V residential service",
            "installation_date": "2010",
            "warning": "ELECTROCUTION HAZARD"
        },
        {
            "type": "cable",
            "location": "Parallel to electric, west side",
            "depth": "12 inches",
            "distance_from_property": "Along driveway",
            "material": "Coaxial cable",
            "owner": "Cable/Internet Provider",
            "installation_date": "2015"
        },
        {
            "type": "storm_drain",
            "location": "Rear property line",
            "depth": "3 feet",
            "distance_from_property": "Along back fence",
            "material": "12-inch concrete pipe",
            "owner": "City Storm Water Management",
            "easement": "15ft drainage easement"
        }
    ]


def _generate_project_warnings(utilities: List[Dict], project_context: Dict) -> List[str]:
    """Generate project-specific utility warnings"""
    
    warnings = []
    project_type = project_context.get("projectType", "")
    room = project_context.get("room", "")
    measurement = project_context.get("measurement", 0)
    
    # Check if project involves digging
    if project_type in ["add_space", "deck_addition", "basement_finish", "add_bedroom"]:
        warnings.append("⚠️ Your project requires excavation - MUST call 811 before ANY digging")
    
    # Check proximity to utilities
    if project_type == "add_space":
        for util in utilities:
            if util["type"] == "gas":
                warnings.append(f"🔥 GAS LINE DETECTED: {util['location']}. Adding to {room} may be near gas service line. CALL 811 - hitting gas line can cause explosion!")
            
            if util["type"] == "electric" and "west side" in util["location"].lower():
                warnings.append(f"⚡ ELECTRIC LINE: Service enters at west side. If extending {room} westward, you will be VERY CLOSE to buried electric. Professional electrician required!")
            
            if util["type"] == "water" and "front" in util["location"].lower():
                warnings.append(f"💧 WATER MAIN: Located 8ft from front property line. If extending toward street, water line relocation may be required ($$$)")
    
    # Foundation work warnings
    if project_type in ["basement_finish", "add_bedroom"]:
        warnings.append("Foundation work may require trenching near utility service lines. Call 811 AND consult structural engineer.")
    
    # Deck/outdoor structure warnings
    if project_type == "deck_addition":
        warnings.append("Deck posts require digging holes 3-4 feet deep. Multiple utilities may be in this area. MANDATORY 811 call!")
        warnings.append("Check local codes: deck footings must be minimum distance from utility lines (typically 18-24 inches)")
    
    return warnings


async def generate_utility_overlay_map(address: str, utilities: List[Dict], property_image: str = None) -> str:
    """
    Generate visual overlay showing utility lines on property.
    
    Args:
        address: Property address
        utilities: List of utility line data
        property_image: Optional aerial/property photo
    
    Returns:
        Path to generated map image
    """
    
    # In production, this would:
    # 1. Get aerial imagery from Google Maps API / Mapbox
    # 2. Overlay utility lines with color coding
    # 3. Add legend and measurements
    # 4. Mark dig zones and safe zones
    
    # For now, return placeholder
    return None
