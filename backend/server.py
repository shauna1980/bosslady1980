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

from services.video_processor import extract_frames_from_video
from services.vision_analyzer import analyze_construction_frame, aggregate_frame_analyses
from services.calibration import calculate_reference_calibration, apply_measurements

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

@api_router.post("/analyze-video/{video_id}")
async def analyze_video(video_id: str, analyze_all: bool = True, max_frames: Optional[int] = None):
    """Analyze all frames in a video"""
    
    try:
        analysis_doc = await db.video_analyses.find_one({"id": video_id})
        
        if not analysis_doc:
            raise HTTPException(status_code=404, detail="Video analysis not found")
        
        frames = analysis_doc.get("frames", [])
        frames_to_analyze = frames[:max_frames] if max_frames else frames
        
        analyzed_frames = []
        
        for frame_info in frames_to_analyze:
            frame_path = frame_info["frame_path"]
            
            if not os.path.exists(frame_path):
                continue
            
            analysis_result = await analyze_construction_frame(frame_path)
            frame_info["analysis"] = analysis_result
            analyzed_frames.append(frame_info)
        
        aggregated = aggregate_frame_analyses([f["analysis"] for f in analyzed_frames])
        
        await db.video_analyses.update_one(
            {"id": video_id},
            {
                "$set": {
                    "frames": analyzed_frames,
                    "aggregated_components": aggregated,
                    "status": "analyzed"
                }
            }
        )
        
        return {
            "video_id": video_id,
            "frames_analyzed": len(analyzed_frames),
            "aggregated_components": aggregated,
            "frames": analyzed_frames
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