import React, { useState, useRef } from 'react';
import axios from 'axios';
import { Upload, Play, Download, Ruler, Video, FileText, Loader2, AlertCircle } from 'lucide-react';
import VideoPlayer from '@/components/EnhancedVideoPlayer';
import FrameTimeline from '@/components/FrameTimeline';
import DetectionPanel from '@/components/DetectionPanel';
import CalibrationControl from '@/components/CalibrationControl';
import ARViewer from '@/components/ARViewer';
import RoleSelector from '@/components/RoleSelector';
import ProjectDefinition from '@/components/ProjectDefinition';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MainApp = () => {
  const [videoFile, setVideoFile] = useState(null);
  const [videoId, setVideoId] = useState(null);
  const [frames, setFrames] = useState([]);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [calibration, setCalibration] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [projectContext, setProjectContext] = useState(null);
  const [showProjectDialog, setShowProjectDialog] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setVideoFile(file);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(`${API}/upload-video`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setVideoId(response.data.video_id);
      setFrames(response.data.frames);
      toast.success(`Video uploaded! ${response.data.total_frames} frames extracted`);
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload video');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyzeVideo = async () => {
    if (!videoId) return;
    
    if (!userRole) {
      toast.error('Please select your role first');
      return;
    }

    // Show project definition dialog
    setShowProjectDialog(true);
  };

  const handleProjectDefined = async (context) => {
    setProjectContext(context);
    setShowProjectDialog(false);
    
    // Start analysis with project context
    await performAnalysis(context);
  };

  const handleSkipProject = async () => {
    setShowProjectDialog(false);
    // Analyze without project context
    await performAnalysis(null);
  };

  const performAnalysis = async (context) => {
    setAnalyzing(true);
    toast.info('Analyzing video with project context... This may take a few moments');

    try {
      const params = new URLSearchParams({
        max_frames: '10',
        role: userRole
      });

      if (context) {
        params.append('project_type', context.projectType);
        if (context.room) params.append('room', context.room);
        if (context.measurement) params.append('measurement', context.measurement);
        if (context.customDescription) params.append('custom_description', context.customDescription);
      }

      const response = await axios.post(`${API}/analyze-video/${videoId}?${params.toString()}`);
      setAnalysis(response.data);
      setFrames(response.data.frames);
      
      const itemCount = response.data.aggregated_components?.total_items || 
                       response.data.aggregated_components?.unique_components || 0;
      toast.success(`Analysis complete! Found ${itemCount} ${userRole}-relevant items`);
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Failed to analyze video');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyCalibration = async (calibrationData) => {
    if (!videoId) return;

    try {
      await axios.post(`${API}/apply-measurements/${videoId}`, calibrationData);
      setCalibration(calibrationData);
      
      const response = await axios.get(`${API}/analysis/${videoId}`);
      setFrames(response.data.frames);
      toast.success('Calibration applied successfully');
    } catch (error) {
      console.error('Calibration error:', error);
      toast.error('Failed to apply calibration');
    }
  };

  const handleDownloadReport = () => {
    if (!analysis) return;

    const report = JSON.stringify(analysis, null, 2);
    const blob = new Blob([report], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `construction-analysis-${videoId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Report downloaded');
  };

  const handleAnnotationAdded = async () => {
    // Refresh analysis data
    try {
      const response = await axios.get(`${API}/analysis/${videoId}`);
      setFrames(response.data.frames);
      setAnalysis({ ...analysis, frames: response.data.frames });
      toast.success('Annotation added successfully');
    } catch (error) {
      console.error('Refresh error:', error);
    }
  };

  const currentFrameData = frames[currentFrame];
  const currentAnalysis = currentFrameData?.analysis;

  return (
    <div className="h-screen bg-[#09090B] flex flex-col overflow-hidden">
      <Toaster position="top-right" />
      
      {/* Top Toolbar */}
      <div className="bg-[#18181B] flex items-center justify-between px-6 py-4 border-b border-[#27272A]">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Video className="w-6 h-6 text-[#FFD60A]" strokeWidth={1.5} />
            <h1 className="text-xl font-black font-heading tracking-tighter text-white">
              PANORAMIC ANALYZER
            </h1>
          </div>
          
          {videoId && <RoleSelector onSelectRole={setUserRole} currentRole={userRole} />}
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            className="hidden"
            data-testid="video-upload-input"
          />
          
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="bg-[#3B82F6] hover:bg-[#2563EB] text-white font-mono text-xs tracking-wider rounded-none"
            data-testid="upload-video-btn"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                UPLOADING...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                UPLOAD VIDEO
              </>
            )}
          </Button>

          {videoId && !analysis && (
            <Button
              onClick={handleAnalyzeVideo}
              disabled={analyzing}
              className="bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider rounded-none"
              data-testid="analyze-video-btn"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ANALYZING...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  ANALYZE VIDEO
                </>
              )}
            </Button>
          )}

          {analysis && (
            <>
              <Button
                onClick={handleDownloadReport}
                className="bg-[#18181B] hover:bg-[#27272A] text-[#A1A1AA] border border-[#27272A] font-mono text-xs tracking-wider rounded-none"
                data-testid="download-report-btn"
              >
                <Download className="w-4 h-4 mr-2" />
                DOWNLOAD REPORT
              </Button>
              <Button
                className="bg-[#18181B] hover:bg-[#27272A] text-[#A1A1AA] border border-[#27272A] font-mono text-xs tracking-wider rounded-none"
                data-testid="export-video-btn"
              >
                <FileText className="w-4 h-4 mr-2" />
                EXPORT ANNOTATED
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Video Player + Timeline */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Video Player */}
          <div className="flex-1 bg-black border-r border-[#27272A] relative overflow-hidden">
            {!videoFile ? (
              <div className="h-full flex flex-col items-center justify-center text-[#A1A1AA]">
                <div className="grid-pattern w-full h-full absolute inset-0 opacity-20" />
                <Video className="w-16 h-16 mb-4 text-[#27272A]" strokeWidth={1} />
                <p className="text-lg font-mono tracking-wider">NO VIDEO LOADED</p>
                <p className="text-sm mt-2 text-[#52525B]">Upload a panoramic construction video to begin</p>
              </div>
            ) : (
              <VideoPlayer
                videoId={videoId}
                frame={currentFrameData}
                analysis={currentAnalysis}
                calibration={calibration}
                frameIndex={currentFrame}
                onAnnotationAdded={handleAnnotationAdded}
              />
            )}
          </div>

          {/* Frame Timeline */}
          {frames.length > 0 && (
            <FrameTimeline
              frames={frames}
              currentFrame={currentFrame}
              onFrameSelect={setCurrentFrame}
            />
          )}
        </div>

        {/* Right: Detection Panel */}
        <div className="w-96 bg-[#09090B] border-l border-[#27272A] flex flex-col overflow-hidden">
          {analysis ? (
            <>
              <CalibrationControl onApplyCalibration={handleApplyCalibration} />
              <ARViewer videoId={videoId} analysisData={analysis} />
              <DetectionPanel
                analysis={currentAnalysis}
                aggregated={analysis?.aggregated_components}
                calibration={calibration}
              />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-[#52525B] p-8 text-center">
              <AlertCircle className="w-12 h-12 mb-4 text-[#27272A]" strokeWidth={1.5} />
              <p className="text-sm font-mono tracking-wider">NO ANALYSIS DATA</p>
              <p className="text-xs mt-2">Upload and analyze a video to view detections</p>
            </div>
          )}
        </div>
      </div>

      {/* Project Definition Dialog */}
      {showProjectDialog && userRole && (
        <ProjectDefinition
          userRole={userRole}
          onDefineProject={handleProjectDefined}
          onSkip={handleSkipProject}
        />
      )}
    </div>
  );
};

export default MainApp;
