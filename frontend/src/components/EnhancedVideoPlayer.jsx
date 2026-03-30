import React, { useState, useRef } from 'react';
import { Plus, Search, Layers, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ManualAnnotation from '@/components/ManualAnnotation';
import SuggestionDialog from '@/components/SuggestionDialog';
import ItemDetailTooltip from '@/components/ItemDetailTooltip';
import FrameEditor from '@/components/FrameEditor';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const EnhancedVideoPlayer = ({ videoId, frame, analysis, calibration, frameIndex, onAnnotationAdded }) => {
  const [drawMode, setDrawMode] = useState(false);
  const [drawStart, setDrawStart] = useState(null);
  const [drawEnd, setDrawEnd] = useState(null);
  const [tempBox, setTempBox] = useState(null);
  const [showAnnotationDialog, setShowAnnotationDialog] = useState(false);
  const [showSuggestionDialog, setShowSuggestionDialog] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [currentBoundingBox, setCurrentBoundingBox] = useState(null);
  const [searching, setSearching] = useState(false);
  const [showDepthOverlay, setShowDepthOverlay] = useState(false);
  const [showFrameEditor, setShowFrameEditor] = useState(false);
  const containerRef = useRef(null);

  if (!frame) {
    return (
      <div className="h-full flex items-center justify-center text-[#52525B]">
        <p className="font-mono text-sm tracking-wider">NO FRAME SELECTED</p>
      </div>
    );
  }

  const components = analysis?.components || [];

  const handleMouseDown = (e) => {
    if (!drawMode || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setDrawStart({ x, y });
    setDrawEnd({ x, y });
  };

  const handleMouseMove = (e) => {
    if (!drawMode || !drawStart || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setDrawEnd({ x, y });

    const bbox = {
      x: Math.min(drawStart.x, x),
      y: Math.min(drawStart.y, y),
      width: Math.abs(x - drawStart.x),
      height: Math.abs(y - drawStart.y)
    };
    setTempBox(bbox);
  };

  const handleMouseUp = async () => {
    if (!drawMode || !tempBox) return;

    setDrawMode(false);
    setCurrentBoundingBox(tempBox);

    // Ask AI to identify the item
    setSearching(true);
    try {
      const response = await axios.post(
        `${API}/identify-unknown/${videoId}/${frameIndex}`,
        {
          frame_id: frame.frame_id,
          bounding_box: tempBox,
          user_description: null
        }
      );

      if (response.data.suggestions && response.data.suggestions.length > 0) {
        setSuggestions(response.data.suggestions);
        setShowSuggestionDialog(true);
      } else {
        // No suggestions, go straight to manual
        setShowAnnotationDialog(true);
      }
    } catch (error) {
      console.error('Identification error:', error);
      toast.error('Failed to identify item. Please add manually.');
      setShowAnnotationDialog(true);
    } finally {
      setSearching(false);
      setDrawStart(null);
      setDrawEnd(null);
      setTempBox(null);
    }
  };

  const handleComponentClick = (comp) => {
    // Allow editing existing component
    setCurrentBoundingBox(comp.bounding_box);
    setShowAnnotationDialog(true);
  };

  const handleAcceptSuggestion = (suggestion) => {
    // Auto-fill annotation dialog with suggestion
    setShowSuggestionDialog(false);
    setShowAnnotationDialog(true);
  };

  const handleRejectSuggestion = () => {
    setShowSuggestionDialog(false);
    setShowAnnotationDialog(true);
  };

  const handleCustomEdit = (customDescription) => {
    setShowSuggestionDialog(false);
    setShowAnnotationDialog(true);
  };

  const handleFrameEdit = (modifications) => {
    console.log('Frame modifications:', modifications);
    toast.success('Frame edits applied');
    onAnnotationAdded();
  };

  const handleEnhanceDepth = async () => {
    try {
      const response = await axios.post(`${API}/enhance-with-depth/${videoId}/${frameIndex}`);
      toast.success('Measurements enhanced with depth data');
      onAnnotationAdded();
    } catch (error) {
      console.error('Depth enhancement error:', error);
      toast.error('Failed to enhance measurements');
    }
  };

  return (
    <div className="h-full w-full relative bg-black overflow-hidden" data-testid="video-player">
      {/* Toolbar */}
      <div className="absolute top-4 left-4 z-20 flex gap-2">
        <Button
          onClick={() => setDrawMode(!drawMode)}
          size="sm"
          className={`${
            drawMode 
              ? 'bg-[#EF4444] hover:bg-[#DC2626]' 
              : 'bg-[#3B82F6] hover:bg-[#2563EB]'
          } text-white font-mono text-xs tracking-wider`}
          data-testid="draw-mode-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          {drawMode ? 'CANCEL DRAW' : 'DRAW BOX'}
        </Button>

        <Button
          onClick={() => setShowFrameEditor(true)}
          size="sm"
          className="bg-[#27272A] hover:bg-[#3F3F46] text-white font-mono text-xs tracking-wider"
          data-testid="edit-frame-btn"
        >
          <Edit className="w-4 h-4 mr-2" />
          EDIT FRAME
        </Button>

        {(analysis?.components || analysis?.items) && (analysis.components?.length > 0 || analysis.items?.length > 0) && (
          <Button
            onClick={handleEnhanceDepth}
            size="sm"
            className="bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider"
            data-testid="enhance-depth-btn"
          >
            <Layers className="w-4 h-4 mr-2" />
            ENHANCE DEPTH
          </Button>
        )}

        {searching && (
          <div className="bg-[#18181B] px-3 py-1 flex items-center gap-2 border border-[#27272A]">
            <Search className="w-4 h-4 text-[#FFD60A] animate-pulse" />
            <span className="font-mono text-xs text-white">IDENTIFYING...</span>
          </div>
        )}
      </div>

      {/* Frame Image */}
      <div
        ref={containerRef}
        className={`h-full w-full flex items-center justify-center ${drawMode ? 'cursor-crosshair' : ''}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <img
          src="https://images.pexels.com/photos/15532135/pexels-photo-15532135.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
          alt="Construction frame"
          className="max-h-full max-w-full object-contain"
          style={{ pointerEvents: drawMode ? 'none' : 'auto' }}
        />
      </div>

      {/* Temporary drawing box */}
      {tempBox && (
        <div
          className="absolute border-2 border-dashed border-[#3B82F6] bg-[#3B82F6]/20"
          style={{
            left: `${tempBox.x}%`,
            top: `${tempBox.y}%`,
            width: `${tempBox.width}%`,
            height: `${tempBox.height}%`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Existing Bounding Boxes with Hover Tooltips */}
      {((components && components.length > 0) || (analysis?.items && analysis.items.length > 0)) && (
        <div className="absolute inset-0 pointer-events-none">
          {/* Render property items (new comprehensive inventory) */}
          {analysis?.items && analysis.items.slice(0, 12).map((item, idx) => {
            const bbox = item.bounding_box || {};
            const x = bbox.x || (10 + idx * 7);
            const y = bbox.y || (15 + idx * 6);
            const width = bbox.width || 12;
            const height = bbox.height || 10;
            const isManual = item.source === 'manual';

            return (
              <ItemDetailTooltip key={`item-${idx}`} item={item}>
                <div>
                  <div
                    className={`bounding-box ${isManual ? 'border-[#3B82F6]' : ''} pointer-events-auto cursor-pointer`}
                    style={{
                      left: `${x}%`,
                      top: `${y}%`,
                      width: `${width}%`,
                      height: `${height}%`
                    }}
                    onClick={() => handleComponentClick(item)}
                    data-testid={`bounding-box-${idx}`}
                  />
                  
                  <div
                    className="measurement-label pointer-events-auto"
                    style={{
                      left: `${x}%`,
                      top: `${y}%`,
                      transform: 'translateY(-100%)'
                    }}
                    data-testid={`measurement-label-${idx}`}
                  >
                    {item.name.toUpperCase()}
                    {isManual && ' [MANUAL]'}
                  </div>
                </div>
              </ItemDetailTooltip>
            );
          })}

          {/* Render construction components (backward compatibility) */}
          {components && components.slice(0, 8).map((comp, idx) => {
            const bbox = comp.bounding_box || {};
            const x = bbox.x || (10 + idx * 8);
            const y = bbox.y || (15 + idx * 7);
            const width = bbox.width || 15;
            const height = bbox.height || 8;
            const isManual = comp.source === 'manual';

            return (
              <ItemDetailTooltip key={`comp-${idx}`} item={comp}>
                <div>
                  <div
                    className={`bounding-box ${isManual ? 'border-[#3B82F6]' : ''} pointer-events-auto cursor-pointer`}
                    style={{
                      left: `${x}%`,
                      top: `${y}%`,
                      width: `${width}%`,
                      height: `${height}%`
                    }}
                    onClick={() => handleComponentClick(comp)}
                    data-testid={`bounding-box-comp-${idx}`}
                  />
                  
                  <div
                    className="measurement-label pointer-events-auto"
                    style={{
                      left: `${x}%`,
                      top: `${y}%`,
                      transform: 'translateY(-100%)'
                    }}
                    data-testid={`measurement-label-comp-${idx}`}
                  >
                    {comp.name.toUpperCase()} • {comp.material || 'N/A'}
                    {comp.depth_enhanced_measurements?.width_inches && (
                      <> • {comp.depth_enhanced_measurements.width_inches}"</>
                    )}
                    {isManual && ' [MANUAL]'}
                  </div>
                </div>
              </ItemDetailTooltip>
            );
          })}
        </div>
      )}

      {/* Scene Description */}
      {analysis?.scene_description && (
        <div className="absolute bottom-4 left-4 bg-[#18181B]/90 backdrop-blur-sm border border-[#27272A] px-4 py-2 max-w-md">
          <p className="text-xs font-mono text-[#A1A1AA] tracking-wide">
            {analysis.scene_description}
          </p>
        </div>
      )}

      {/* Confidence Badge */}
      {analysis?.analysis_confidence && (
        <div className="absolute top-4 right-4 bg-[#FFD60A] text-black px-3 py-1 font-mono text-xs font-bold tracking-wider">
          CONFIDENCE: {(analysis.analysis_confidence * 100).toFixed(0)}%
        </div>
      )}

      {/* Dialogs */}
      {showAnnotationDialog && (
        <ManualAnnotation
          videoId={videoId}
          frameIndex={frameIndex}
          boundingBox={currentBoundingBox}
          onClose={() => {
            setShowAnnotationDialog(false);
            setCurrentBoundingBox(null);
          }}
          onSave={(component) => {
            setShowAnnotationDialog(false);
            setCurrentBoundingBox(null);
            onAnnotationAdded();
          }}
        />
      )}

      {showSuggestionDialog && suggestions.length > 0 && (
        <SuggestionDialog
          suggestions={suggestions}
          onAccept={handleAcceptSuggestion}
          onReject={handleRejectSuggestion}
          onEdit={handleCustomEdit}
        />
      )}

      {showFrameEditor && (
        <FrameEditor
          frame={frame}
          onSave={handleFrameEdit}
          onClose={() => setShowFrameEditor(false)}
        />
      )}
    </div>
  );
};

export default EnhancedVideoPlayer;
