from fastapi import FastAPI, APIRouter, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import tempfile
import shutil
import base64

from services.video_processor import extract_frames_from_video


async def analyze_frame_with_project_context(image_path: str, role: str, project_context: dict = None):
    """Analyze frame with both role and project context"""
    from services.role_based_analyzer import analyze_frame_by_role
    
    # If no project context, use standard role analysis
    if not project_context:
        return await analyze_frame_by_role(image_path, role)
    
    # Enhance analysis with project context
    base_analysis = await analyze_frame_by_role(image_path, role)
    base_analysis["project_context"] = project_context
    
    return base_analysis

def calculate_project_requirements(items: list, project_context: dict) -> dict:
    """Calculate project-specific requirements (outlets, square footage, etc.)"""
    
    try:
        # Extract current room dimensions from detected items
        walls = [item for item in items if 'wall' in item.get('name', '').lower()]
        current_room_data = {}
        
        # Example calculation for adding space
        if project_context.get('measurement'):
            extension_feet = float(project_context['measurement'])
            
            # Estimate current square footage (simplified - would use wall detection in reality)
            estimated_current_sqft = 168  # Placeholder
            
            # Calculate new square footage
            new_sqft = estimated_current_sqft + (12 * extension_feet)  # Assuming 12ft width
            
            # Calculate code requirements
            # NEC requires receptacle outlet every 12 feet along wall
            wall_length_added = extension_feet
            new_outlets_needed = max(1, int(wall_length_added / 12))
            
            # Lighting requirements
            new_lights_needed = max(1, int(new_sqft / 150))  # Rough estimate
            
            return {
                "current_sqft": estimated_current_sqft,
                "new_total_sqft": new_sqft,
                "added_sqft": new_sqft - estimated_current_sqft,
                "extension_length_ft": extension_feet,
                "code_requirements": {
                    "outlets_to_add": new_outlets_needed,
                    "lights_to_add": new_lights_needed,
                    "hvac_adjustment": "May need additional vent or return" if new_sqft > 200 else "Current HVAC likely sufficient",
                    "insulation_sqft": extension_feet * 8,  # Assuming 8ft ceiling
                    "drywall_sheets": int((extension_feet * 8 * 2) / 32) + 1  # Both sides
                },
                "estimated_materials": {
                    "2x4_studs": int(extension_feet / 1.5) + 2,  # 16" on center
                    "electrical_wire_ft": new_outlets_needed * 25,
                    "outlet_boxes": new_outlets_needed
                }
            }
    except Exception as e:
        logging.error(f"Error calculating project requirements: {str(e)}")
        return {"error": str(e)}
    
    return {}

from services.vision_analyzer import analyze_construction_frame, aggregate_frame_analyses
from services.property_analyzer import analyze_property_frame
from services.role_based_analyzer import analyze_frame_by_role, ROLE_CONFIGS
from services.calibration import calculate_reference_calibration, apply_measurements
from services.depth_estimator import DepthEstimator, enhance_measurements_with_depth
from services.visual_search import identify_unknown_item
from services.fixture_compatibility import analyze_fixture_details, check_replacement_compatibility
from services.utility_locator import lookup_property_utilities
from services.property_intelligence import get_comprehensive_property_report, generate_property_summary

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Panoramic Construction Analyzer")
api_router = APIRouter(prefix="/api")

class VideoAnalysis(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    video_filename: str
    total_frames: int
    frames: List[Dict[str, Any]]
    aggregated_components: Dict[str, Any]
    calibration: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FrameAnalysisResult(BaseModel):
    frame_index: int
    frame_timestamp: float
    components: List[Dict[str, Any]]
    materials: List[Dict[str, Any]]
    scene_description: str
    confidence: float

class CalibrationRequest(BaseModel):
    reference_object_type: str
    known_width_inches: float
    pixel_width: int
    known_distance_inches: float = 24.0

@api_router.get("/")
async def root():
    return {"message": "Panoramic Construction Analyzer API", "status": "active"}

@api_router.post("/upload-video")
async def upload_video(file: UploadFile = File(...)):
    """Upload a video file and extract frames for analysis"""
    
    if not file.filename.lower().endswith(('.mp4', '.avi', '.mov', '.mkv', '.webm')):
        raise HTTPException(status_code=400, detail="File must be a video format (.mp4, .avi, .mov, .mkv, .webm)")
    
    try:
        with tempfile.TemporaryDirectory() as temp_dir:
            video_path = os.path.join(temp_dir, file.filename)
            frames_dir = os.path.join(temp_dir, "frames")
            os.makedirs(frames_dir, exist_ok=True)
            
            with open(video_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            frame_paths = extract_frames_from_video(video_path, frames_dir, frame_interval=30, max_frames=20)
            
            video_id = str(uuid.uuid4())
            frame_data = []
            
            for idx, frame_path in enumerate(frame_paths):
                frame_id = f"{video_id}_frame_{idx}"
                dest_path = f"/tmp/{frame_id}.jpg"
                shutil.copy(frame_path, dest_path)
                
                frame_data.append({
                    "frame_index": idx,
                    "frame_id": frame_id,
                    "frame_path": dest_path,
                    "timestamp": idx * 1.0
                })
            
            analysis_doc = {
                "id": video_id,
                "video_filename": file.filename,
                "total_frames": len(frame_paths),
                "frames": frame_data,
                "aggregated_components": {},
                "created_at": datetime.now(timezone.utc).isoformat(),
                "status": "uploaded"
            }
            
            await db.video_analyses.insert_one(analysis_doc)
            
            return {
                "video_id": video_id,
                "filename": file.filename,
                "total_frames": len(frame_paths),
                "frames": frame_data,
                "message": "Video uploaded and frames extracted successfully"
            }
    
    except Exception as e:
        logging.error(f"Error processing video: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing video: {str(e)}")

@api_router.post("/analyze-frame/{video_id}/{frame_index}")
async def analyze_single_frame(video_id: str, frame_index: int):
    """Analyze a single frame for construction components and materials"""
    
    try:
        analysis_doc = await db.video_analyses.find_one({"id": video_id})
        
        if not analysis_doc:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        frames = analysis_doc.get("frames", [])
        
        if frame_index >= len(frames):
            raise HTTPException(status_code=404, detail="Frame not found")
        
        frame_info = frames[frame_index]
        frame_path = frame_info["frame_path"]
        
        if not os.path.exists(frame_path):
            raise HTTPException(status_code=404, detail="Frame file not found")
        
        analysis_result = await analyze_construction_frame(frame_path)
        
        frame_info["analysis"] = analysis_result
        frames[frame_index] = frame_info
        
        await db.video_analyses.update_one(
            {"id": video_id},
            {"$set": {"frames": frames}}
        )
        
        return {
            "video_id": video_id,
            "frame_index": frame_index,
            "analysis": analysis_result
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error analyzing frame: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error analyzing frame: {str(e)}")

@api_router.post("/analyze-frame-property/{video_id}/{frame_index}")
async def analyze_single_frame_property(video_id: str, frame_index: int):
    """Analyze a single frame for ALL property items (furniture, appliances, decor, etc.)"""
    
    try:
        analysis_doc = await db.video_analyses.find_one({"id": video_id})
        
        if not analysis_doc:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        frames = analysis_doc.get("frames", [])
        
        if frame_index >= len(frames):
            raise HTTPException(status_code=404, detail="Frame not found")
        
        frame_info = frames[frame_index]
        frame_path = frame_info["frame_path"]
        
        if not os.path.exists(frame_path):
            raise HTTPException(status_code=404, detail="Frame file not found")
        
        analysis_result = await analyze_property_frame(frame_path, include_all_items=True)
        
        frame_info["analysis"] = analysis_result
        frames[frame_index] = frame_info
        
        await db.video_analyses.update_one(
            {"id": video_id},
            {"$set": {"frames": frames}}
        )
        
        return {
            "video_id": video_id,
            "frame_index": frame_index,
            "analysis": analysis_result
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error analyzing frame: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error analyzing frame: {str(e)}")

        
        frame_info["analysis"] = analysis_result
        frames[frame_index] = frame_info
        
        await db.video_analyses.update_one(
            {"id": video_id},
            {"$set": {"frames": frames}}
        )
        
        return {
            "video_id": video_id,
            "frame_index": frame_index,
            "analysis": analysis_result
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error analyzing frame: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error analyzing frame: {str(e)}")

@api_router.post("/analyze-video/{video_id}")
async def analyze_video(
    video_id: str, 
    analyze_all: bool = True, 
    max_frames: Optional[int] = None, 
    role: str = "homeowner",
    project_type: Optional[str] = None,
    room: Optional[str] = None,
    measurement: Optional[str] = None,
    custom_description: Optional[str] = None
):
    """Analyze all frames in a video with role-based detection and project context"""
    
    try:
        analysis_doc = await db.video_analyses.find_one({"id": video_id})
        
        if not analysis_doc:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        frames = analysis_doc.get("frames", [])
        frames_to_analyze = frames[:max_frames] if max_frames else frames
        
        # Build project context for AI
        project_context = None
        if project_type:
            project_context = {
                "project_type": project_type,
                "room": room,
                "measurement": measurement,
                "custom_description": custom_description
            }
        
        analyzed_frames = []
        
        for frame_info in frames_to_analyze:
            frame_path = frame_info["frame_path"]
            
            if not os.path.exists(frame_path):
                continue
            
            # Use role-based analysis with project context
            analysis_result = await analyze_frame_with_project_context(
                frame_path, 
                role=role, 
                project_context=project_context
            )
            frame_info["analysis"] = analysis_result
            analyzed_frames.append(frame_info)
        
        # Aggregate results with project-specific calculations
        all_items = []
        for frame in analyzed_frames:
            if "analysis" in frame and "items" in frame["analysis"]:
                all_items.extend(frame["analysis"]["items"])
        
        aggregated = {
            "total_frames_analyzed": len(analyzed_frames),
            "total_items": len(all_items),
            "unique_components": len(set([item.get("name", "") for item in all_items])),
            "user_role": role,
            "role_config": ROLE_CONFIGS.get(role, {}),
            "project_context": project_context
        }
        
        # Add project-specific calculations
        if project_context and role == "builder" and measurement:
            aggregated["project_calculations"] = calculate_project_requirements(
                all_items, 
                project_context
            )
        
        await db.video_analyses.update_one(
            {"id": video_id},
            {
                "$set": {
                    "frames": analyzed_frames,
                    "aggregated_components": aggregated,
                    "user_role": role,
                    "project_context": project_context,
                    "status": "analyzed"
                }
            }
        )
        
        return {
            "video_id": video_id,
            "frames_analyzed": len(analyzed_frames),
            "aggregated_components": aggregated,
            "frames": analyzed_frames,
            "user_role": role,
            "project_context": project_context
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error analyzing video: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error analyzing video: {str(e)}")

@api_router.get("/analysis/{video_id}")
async def get_analysis(video_id: str):
    """Retrieve analysis results for a video"""
    
    analysis_doc = await db.video_analyses.find_one({"id": video_id}, {"_id": 0})
    
    if not analysis_doc:
        raise HTTPException(status_code=404, detail="Analysis not found")
    
    return analysis_doc

@api_router.post("/calibrate")
async def calibrate_reference(request: CalibrationRequest):
    """Calculate calibration parameters from reference object"""
    
    try:
        calibration = calculate_reference_calibration(
            reference_type=request.reference_object_type,
            known_width_inches=request.known_width_inches,
            pixel_width=request.pixel_width,
            known_distance_inches=request.known_distance_inches
        )
        
        return calibration
    
    except Exception as e:
        logging.error(f"Error calculating calibration: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error calculating calibration: {str(e)}")

@api_router.post("/apply-measurements/{video_id}")
async def apply_measurements_to_analysis(video_id: str, calibration: Dict[str, Any]):
    """Apply calibration measurements to existing analysis"""
    
    try:
        analysis_doc = await db.video_analyses.find_one({"id": video_id})
        
        if not analysis_doc:
            raise HTTPException(status_code=404, detail="Analysis not found")
        
        frames = analysis_doc.get("frames", [])
        
        for frame_info in frames:
            if "analysis" in frame_info:
                frame_info["analysis"] = apply_measurements(
                    frame_info["analysis"],
                    calibration
                )
        
        await db.video_analyses.update_one(
            {"id": video_id},
            {
                "$set": {
                    "frames": frames,
                    "calibration": calibration
                }
            }
        )
        
        return {"message": "Measurements applied successfully", "video_id": video_id}
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error applying measurements: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error applying measurements: {str(e)}")

class ManualAnnotation(BaseModel):
    component_name: str
    category: str
    material: str
    condition: str
    bounding_box: Dict[str, float]
    user_notes: Optional[str] = None
    voice_input: Optional[str] = None

class UnknownItemRequest(BaseModel):
    frame_id: str
    bounding_box: Dict[str, float]
    user_description: Optional[str] = None

@api_router.post("/manual-annotation/{video_id}/{frame_index}")
async def add_manual_annotation(
    video_id: str,
    frame_index: int,
    annotation: ManualAnnotation
):
    """Add or update manual annotation for a component"""
    
    try:
        analysis_doc = await db.video_analyses.find_one({"id": video_id})
        
        if not analysis_doc:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        frames = analysis_doc.get("frames", [])
        
        if frame_index >= len(frames):
            raise HTTPException(status_code=404, detail="Frame not found")
        
        frame = frames[frame_index]
        
        if "analysis" not in frame:
            frame["analysis"] = {"components": [], "scene_description": "", "analysis_confidence": 0.5}
        
        # Add manual annotation to components
        manual_component = {
            "name": annotation.component_name,
            "category": annotation.category,
            "material": annotation.material,
            "condition": annotation.condition,
            "bounding_box": annotation.bounding_box,
            "confidence": 1.0,
            "source": "manual",
            "user_notes": annotation.user_notes,
            "voice_input": annotation.voice_input
        }
        
        frame["analysis"]["components"].append(manual_component)
        
        await db.video_analyses.update_one(
            {"id": video_id},
            {"$set": {"frames": frames}}
        )
        
        return {
            "message": "Manual annotation added successfully",
            "component": manual_component
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error adding manual annotation: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error adding manual annotation: {str(e)}")

@api_router.post("/analyze-fixture")
async def analyze_fixture(file: UploadFile = File(...), fixture_type: str = "faucet"):
    """Analyze a plumbing fixture in detail for replacement planning"""
    
    try:
        with tempfile.TemporaryDirectory() as temp_dir:
            fixture_path = os.path.join(temp_dir, file.filename)
            
            with open(fixture_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            analysis = await analyze_fixture_details(fixture_path, fixture_type)
            
            return {
                "fixture_analysis": analysis,
                "message": "Fixture analyzed successfully"
            }
    
    except Exception as e:
        logging.error(f"Fixture analysis error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/check-replacement-compatibility")
async def check_compatibility(
    replacement_image: UploadFile = File(...),
    current_fixture: str = None
):
    """Check if a replacement fixture is compatible with current one"""
    
    try:
        import json as json_lib
        current = json_lib.loads(current_fixture) if current_fixture else {}
        
        with tempfile.TemporaryDirectory() as temp_dir:
            replacement_path = os.path.join(temp_dir, replacement_image.filename)
            
            with open(replacement_path, "wb") as buffer:
                shutil.copyfileobj(replacement_image.file, buffer)
            
            compatibility = await check_replacement_compatibility(current, replacement_path)
            
            return compatibility
    
    except Exception as e:
        logging.error(f"Compatibility check error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/lookup-utilities")
async def lookup_utilities(request: dict):
    """Look up utility line locations from government/municipal databases"""
    
    try:
        address = request.get("address")
        project_context = request.get("project_context")
        
        if not address:
            raise HTTPException(status_code=400, detail="Address is required")
        
        utility_data = await lookup_property_utilities(address, project_context)
        
        return utility_data
    
    except Exception as e:
        logging.error(f"Utility lookup error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/property-intelligence")
async def property_intelligence_report(request: dict):
    """Generate comprehensive property intelligence report for real estate purposes"""
    
    try:
        address = request.get("address")
        
        if not address:
            raise HTTPException(status_code=400, detail="Address is required")
        
        report = await get_comprehensive_property_report(address)
        summary = generate_property_summary(report)
        
        return {
            "report": report,
            "summary": summary
        }
    
    except Exception as e:
        logging.error(f"Property intelligence error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/identify-unknown/{video_id}/{frame_index}")
async def identify_unknown(
    video_id: str,
    frame_index: int,
    request: UnknownItemRequest
):
    """Identify an unknown item using visual search"""
    
    try:
        analysis_doc = await db.video_analyses.find_one({"id": video_id})
        
        if not analysis_doc:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        frames = analysis_doc.get("frames", [])
        
        if frame_index >= len(frames):
            raise HTTPException(status_code=404, detail="Frame not found")
        
        frame_info = frames[frame_index]
        frame_path = frame_info["frame_path"]
        
        if not os.path.exists(frame_path):
            raise HTTPException(status_code=404, detail="Frame file not found")
        
        # Use visual search to identify item
        result = await identify_unknown_item(frame_path, request.user_description)
        
        return {
            "video_id": video_id,
            "frame_index": frame_index,
            "suggestions": result.get("suggestions", []),
            "method": result.get("method"),
            "requires_confirmation": True
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error identifying unknown item: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error identifying unknown item: {str(e)}")

@api_router.post("/enhance-with-depth/{video_id}/{frame_index}")
async def enhance_with_depth(video_id: str, frame_index: int):
    """Enhance measurements using depth estimation"""
    
    try:
        analysis_doc = await db.video_analyses.find_one({"id": video_id})
        
        if not analysis_doc:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        frames = analysis_doc.get("frames", [])
        
        if frame_index >= len(frames):
            raise HTTPException(status_code=404, detail="Frame not found")
        
        frame_info = frames[frame_index]
        frame_path = frame_info["frame_path"]
        
        if not os.path.exists(frame_path):
            raise HTTPException(status_code=404, detail="Frame file not found")
        
        if "analysis" not in frame_info or "components" not in frame_info["analysis"]:
            raise HTTPException(status_code=400, detail="No components to enhance")
        
        # Enhance with depth
        enhanced_components = enhance_measurements_with_depth(
            frame_info["analysis"]["components"],
            frame_path
        )
        
        frame_info["analysis"]["components"] = enhanced_components
        frame_info["analysis"]["depth_enhanced"] = True
        
        await db.video_analyses.update_one(
            {"id": video_id},
            {"$set": {"frames": frames}}
        )
        
        return {
            "message": "Measurements enhanced with depth data",
            "components": enhanced_components
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error enhancing with depth: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error enhancing with depth: {str(e)}")

@api_router.post("/generate-ar-marker/{video_id}")
async def generate_ar_marker(video_id: str):
    """Generate QR code marker for AR visualization"""
    
    try:
        import qrcode
        from io import BytesIO
        
        # Generate QR code with AR viewer URL
        ar_url = f"https://panorama-annotator.preview.emergentagent.com/ar-view/{video_id}"
        
        qr = qrcode.QRCode(version=1, box_size=10, border=4)
        qr.add_data(ar_url)
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        
        buffer = BytesIO()
        img.save(buffer, format="PNG")
        buffer.seek(0)
        
        qr_base64 = base64.standard_b64encode(buffer.getvalue()).decode("utf-8")
        
        return {
            "qr_code": f"data:image/png;base64,{qr_base64}",
            "ar_url": ar_url,
            "video_id": video_id
        }
    
    except Exception as e:
        logging.error(f"Error generating AR marker: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating AR marker: {str(e)}")

        if not analysis_doc:
            raise HTTPException(status_code=404, detail="Analysis not found")
        
        frames = analysis_doc.get("frames", [])
        
        for frame_info in frames:
            if "analysis" in frame_info:
                frame_info["analysis"] = apply_measurements(
                    frame_info["analysis"],
                    calibration
                )
        
        await db.video_analyses.update_one(
            {"id": video_id},
            {
                "$set": {
                    "frames": frames,
                    "calibration": calibration
                }
            }
        )
        
        return {"message": "Measurements applied successfully", "video_id": video_id}
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error applying measurements: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error applying measurements: {str(e)}")

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()