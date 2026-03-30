import requests
import sys
import json
import tempfile
import os
from datetime import datetime
from pathlib import Path

class ConstructionAnalyzerTester:
    def __init__(self, base_url="https://panorama-annotator.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.video_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if not endpoint.startswith('http') else endpoint
        headers = {}
        
        if data and not files:
            headers['Content-Type'] = 'application/json'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, data=data, timeout=60)
                else:
                    response = requests.post(url, json=data, headers=headers, timeout=60)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 500:
                        print(f"   Response: {response_data}")
                    return True, response_data
                except:
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timeout")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        success, response = self.run_test(
            "API Root",
            "GET",
            "",
            200
        )
        return success

    def test_video_upload(self):
        """Test video upload functionality"""
        # Use the real test video file created by create_test_video.py
        test_video_path = "/app/test_construction_video.mp4"
        
        if not os.path.exists(test_video_path):
            print(f"❌ Test video not found at {test_video_path}")
            return False
            
        try:
            with open(test_video_path, 'rb') as f:
                files = {'file': ('test_construction_video.mp4', f, 'video/mp4')}
                success, response = self.run_test(
                    "Video Upload",
                    "POST",
                    "upload-video",
                    200,  # Expecting 200 for successful upload
                    files=files
                )
            
            if success and isinstance(response, dict):
                self.video_id = response.get('video_id')
                print(f"   Video ID: {self.video_id}")
                return True
            return False
            
        except Exception as e:
            print(f"❌ Error uploading video: {str(e)}")
            return False

    def test_invalid_video_upload(self):
        """Test upload with invalid file format"""
        test_content = b"not a video file"
        
        with tempfile.NamedTemporaryFile(suffix='.txt', delete=False) as temp_file:
            temp_file.write(test_content)
            temp_file.flush()
            
            try:
                with open(temp_file.name, 'rb') as f:
                    files = {'file': ('test_file.txt', f, 'text/plain')}
                    success, response = self.run_test(
                        "Invalid Video Upload",
                        "POST",
                        "upload-video",
                        400,  # Expecting 400 for invalid format
                        files=files
                    )
                return success
                
            finally:
                os.unlink(temp_file.name)

    def test_analyze_single_frame(self):
        """Test single frame analysis"""
        if not self.video_id:
            print("❌ Skipping frame analysis - no video uploaded")
            return False
            
        success, response = self.run_test(
            "Analyze Single Frame",
            "POST",
            f"analyze-frame/{self.video_id}/0",
            200
        )
        return success

    def test_analyze_video(self):
        """Test full video analysis"""
        if not self.video_id:
            print("❌ Skipping video analysis - no video uploaded")
            return False
            
        success, response = self.run_test(
            "Analyze Video",
            "POST",
            f"analyze-video/{self.video_id}?max_frames=2",
            200
        )
        return success

    def test_get_analysis(self):
        """Test retrieving analysis results"""
        if not self.video_id:
            print("❌ Skipping get analysis - no video uploaded")
            return False
            
        success, response = self.run_test(
            "Get Analysis",
            "GET",
            f"analysis/{self.video_id}",
            200
        )
        return success

    def test_calibration(self):
        """Test calibration calculation"""
        calibration_data = {
            "reference_object_type": "standard_brick",
            "known_width_inches": 3.625,
            "pixel_width": 100,
            "known_distance_inches": 24.0
        }
        
        success, response = self.run_test(
            "Calculate Calibration",
            "POST",
            "calibrate",
            200,
            data=calibration_data
        )
        return success

    def test_apply_measurements(self):
        """Test applying measurements to analysis"""
        if not self.video_id:
            print("❌ Skipping apply measurements - no video uploaded")
            return False
            
        calibration_data = {
            "reference_type": "standard_brick",
            "known_width_inches": 3.625,
            "pixel_width": 100,
            "focal_length": 658.5,
            "pixels_per_inch": 27.6
        }
        
        success, response = self.run_test(
            "Apply Measurements",
            "POST",
            f"apply-measurements/{self.video_id}",
            200,
            data=calibration_data
        )
        return success

    def test_nonexistent_video(self):
        """Test accessing non-existent video"""
        fake_id = "nonexistent-video-id"
        
        success, response = self.run_test(
            "Non-existent Video",
            "GET",
            f"analysis/{fake_id}",
            404
        )
        return success

    def test_invalid_frame_index(self):
        """Test accessing invalid frame index"""
        if not self.video_id:
            print("❌ Skipping invalid frame test - no video uploaded")
            return False
            
        success, response = self.run_test(
            "Invalid Frame Index",
            "POST",
            f"analyze-frame/{self.video_id}/999",
            404
        )
        return success

def main():
    print("🚀 Starting Construction Analyzer API Tests")
    print("=" * 50)
    
    tester = ConstructionAnalyzerTester()
    
    # Test sequence
    test_results = []
    
    # Basic connectivity
    test_results.append(tester.test_root_endpoint())
    
    # Video upload tests
    test_results.append(tester.test_invalid_video_upload())
    test_results.append(tester.test_video_upload())
    
    # Analysis tests (depend on successful upload)
    test_results.append(tester.test_analyze_single_frame())
    test_results.append(tester.test_analyze_video())
    test_results.append(tester.test_get_analysis())
    
    # Calibration tests
    test_results.append(tester.test_calibration())
    test_results.append(tester.test_apply_measurements())
    
    # Error handling tests
    test_results.append(tester.test_nonexistent_video())
    test_results.append(tester.test_invalid_frame_index())
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    print(f"🎯 Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.video_id:
        print(f"📹 Test Video ID: {tester.video_id}")
    
    # Detailed results
    failed_tests = tester.tests_run - tester.tests_passed
    if failed_tests > 0:
        print(f"⚠️  {failed_tests} tests failed - check logs above for details")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())