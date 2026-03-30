import cv2
import numpy as np
import os

def create_test_video(filename='test_construction_video.mp4', duration_seconds=2, fps=30):
    """Create a minimal test video file for testing purposes"""
    
    # Video properties
    width, height = 640, 480
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    
    # Create video writer
    out = cv2.VideoWriter(filename, fourcc, fps, (width, height))
    
    total_frames = duration_seconds * fps
    
    for frame_num in range(total_frames):
        # Create a simple frame with some construction-like elements
        frame = np.zeros((height, width, 3), dtype=np.uint8)
        
        # Add some simple shapes to simulate construction elements
        # Rectangle (wall)
        cv2.rectangle(frame, (50, 100), (200, 300), (100, 100, 100), -1)
        
        # Line (beam)
        cv2.line(frame, (0, 200), (width, 200), (150, 150, 150), 5)
        
        # Circle (pipe or column)
        cv2.circle(frame, (400, 250), 30, (80, 80, 80), -1)
        
        # Add some text
        cv2.putText(frame, f'Frame {frame_num}', (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
        
        out.write(frame)
    
    out.release()
    print(f"Created test video: {filename}")
    return filename

if __name__ == "__main__":
    create_test_video()