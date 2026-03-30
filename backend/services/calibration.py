from typing import Dict, Any

REFERENCE_OBJECTS = {
    "standard_brick": {"width_inches": 3.625, "height_inches": 2.25},
    "standard_door": {"width_inches": 36, "height_inches": 80},
    "ceiling_height": {"height_inches": 96},
    "measuring_tape": {"per_inch": 1},
    "2x4_lumber": {"width_inches": 3.5, "height_inches": 1.5}
}

def calculate_reference_calibration(
    reference_type: str,
    known_width_inches: float,
    pixel_width: int,
    known_distance_inches: float = 24.0
) -> Dict[str, Any]:
    """
    Calculate calibration parameters from a reference object.
    
    Args:
        reference_type: Type of reference object
        known_width_inches: Physical width of object in inches
        pixel_width: Width of object in pixels
        known_distance_inches: Distance from camera during calibration
    
    Returns:
        Calibration parameters including focal length
    """
    
    focal_length = (pixel_width * known_distance_inches) / known_width_inches
    
    return {
        "reference_type": reference_type,
        "known_width_inches": known_width_inches,
        "pixel_width": pixel_width,
        "known_distance_inches": known_distance_inches,
        "focal_length": focal_length,
        "pixels_per_inch": pixel_width / known_width_inches
    }

def estimate_object_distance(
    pixel_width: int,
    focal_length: float,
    known_width_inches: float
) -> float:
    """
    Estimate distance to object using triangle similarity.
    
    Args:
        pixel_width: Width of object in pixels
        focal_length: Camera focal length
        known_width_inches: Physical width of object
    
    Returns:
        Estimated distance in inches
    """
    
    if pixel_width == 0:
        return float('inf')
    
    distance = (focal_length * known_width_inches) / pixel_width
    return distance

def apply_measurements(
    analysis: Dict[str, Any],
    calibration: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Apply calibration measurements to existing analysis.
    
    Args:
        analysis: Frame analysis results
        calibration: Calibration parameters
    
    Returns:
        Analysis with measurement data applied
    """
    
    focal_length = calibration.get("focal_length", 0)
    pixels_per_inch = calibration.get("pixels_per_inch", 1)
    
    if "components" in analysis:
        for component in analysis["components"]:
            bbox = component.get("bounding_box", {})
            pixel_width = bbox.get("width", 0)
            pixel_height = bbox.get("height", 0)
            
            estimated_width = component.get("estimated_width_inches", 12)
            
            if focal_length > 0 and pixel_width > 0:
                distance = estimate_object_distance(pixel_width, focal_length, estimated_width)
                component["calibrated_distance_inches"] = round(distance, 2)
            
            if pixels_per_inch > 0:
                component["calibrated_width_inches"] = round(pixel_width / pixels_per_inch, 2)
                component["calibrated_height_inches"] = round(pixel_height / pixels_per_inch, 2)
    
    return analysis