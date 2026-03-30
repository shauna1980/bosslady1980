import cv2
import os
from typing import List
import logging

logger = logging.getLogger(__name__)

def extract_frames_from_video(
    video_path: str,
    output_dir: str,
    frame_interval: int = 30,
    max_frames: int = None
) -> List[str]:
    """
    Extract frames from video file at specified intervals.
    
    Args:
        video_path: Path to input video file
        output_dir: Directory to save extracted frames
        frame_interval: Extract every Nth frame (30 = ~1 frame/second at 30fps)
        max_frames: Maximum number of frames to extract
    
    Returns:
        List of paths to extracted frame images
    """
    
    vid = cv2.VideoCapture(video_path)
    
    if not vid.isOpened():
        raise ValueError(f"Could not open video file: {video_path}")
    
    os.makedirs(output_dir, exist_ok=True)
    frame_paths = []
    frame_count = 0
    extracted_count = 0
    
    try:
        while True:
            success, image = vid.read()
            
            if not success:
                break
            
            if frame_count % frame_interval == 0:
                if max_frames and extracted_count >= max_frames:
                    break
                
                frame_filename = f"frame_{extracted_count:06d}.jpg"
                frame_path = os.path.join(output_dir, frame_filename)
                cv2.imwrite(frame_path, image)
                frame_paths.append(frame_path)
                extracted_count += 1
            
            frame_count += 1
    
    finally:
        vid.release()
    
    logger.info(f"Extracted {extracted_count} frames from {video_path}")
    return frame_paths

def preprocess_frame(image_path: str, max_dimension: int = 1536) -> str:
    """
    Preprocess frame image for optimal vision API input.
    
    Args:
        image_path: Path to frame image
        max_dimension: Maximum width or height in pixels
    
    Returns:
        Path to preprocessed image
    """
    
    image = cv2.imread(image_path)
    
    if image is None:
        raise ValueError(f"Could not read image: {image_path}")
    
    height, width = image.shape[:2]
    scale_factor = max_dimension / max(height, width)
    
    if scale_factor < 1.0:
        new_width = int(width * scale_factor)
        new_height = int(height * scale_factor)
        image = cv2.resize(image, (new_width, new_height), interpolation=cv2.INTER_LANCZOS4)
        cv2.imwrite(image_path, image)
    
    return image_path