import React, { useState } from 'react';
import { RotateCw, Sun, Contrast, Crop, ZoomIn, ZoomOut, Undo, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const FrameEditor = ({ frame, onSave, onClose }) => {
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [modified, setModified] = useState(false);

  const handleReset = () => {
    setBrightness(100);
    setContrast(100);
    setRotation(0);
    setZoom(100);
    setModified(false);
  };

  const handleSave = () => {
    const modifications = {
      brightness,
      contrast,
      rotation,
      zoom
    };
    onSave(modifications);
    toast.success('Frame modifications saved');
    onClose();
  };

  const imageStyle = {
    filter: `brightness(${brightness}%) contrast(${contrast}%)`,
    transform: `rotate(${rotation}deg) scale(${zoom / 100})`,
    transition: 'all 0.2s ease'
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="bg-[#18181B] border border-[#27272A] text-white max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-mono text-[#FFD60A] tracking-wider">EDIT FRAME</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 mt-4">
          {/* Preview */}
          <div className="bg-black p-4 border border-[#27272A] flex items-center justify-center overflow-hidden">
            <img
              src={frame?.frame_path || "https://images.pexels.com/photos/15532135/pexels-photo-15532135.jpeg"}
              alt="Frame preview"
              style={imageStyle}
              className="max-w-full max-h-96 object-contain"
            />
          </div>

          {/* Controls */}
          <div className="space-y-4">
            {/* Brightness */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="font-mono text-xs text-[#A1A1AA] uppercase flex items-center gap-2">
                  <Sun className="w-4 h-4" />
                  Brightness
                </Label>
                <span className="font-mono text-xs text-[#FFD60A] font-bold">{brightness}%</span>
              </div>
              <Slider
                value={[brightness]}
                onValueChange={(v) => { setBrightness(v[0]); setModified(true); }}
                min={0}
                max={200}
                step={1}
                className="cursor-pointer"
                data-testid="brightness-slider"
              />
            </div>

            {/* Contrast */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="font-mono text-xs text-[#A1A1AA] uppercase flex items-center gap-2">
                  <Contrast className="w-4 h-4" />
                  Contrast
                </Label>
                <span className="font-mono text-xs text-[#FFD60A] font-bold">{contrast}%</span>
              </div>
              <Slider
                value={[contrast]}
                onValueChange={(v) => { setContrast(v[0]); setModified(true); }}
                min={0}
                max={200}
                step={1}
                className="cursor-pointer"
                data-testid="contrast-slider"
              />
            </div>

            {/* Rotation */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="font-mono text-xs text-[#A1A1AA] uppercase flex items-center gap-2">
                  <RotateCw className="w-4 h-4" />
                  Rotation
                </Label>
                <span className="font-mono text-xs text-[#FFD60A] font-bold">{rotation}°</span>
              </div>
              <Slider
                value={[rotation]}
                onValueChange={(v) => { setRotation(v[0]); setModified(true); }}
                min={-180}
                max={180}
                step={1}
                className="cursor-pointer"
                data-testid="rotation-slider"
              />
            </div>

            {/* Zoom */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="font-mono text-xs text-[#A1A1AA] uppercase flex items-center gap-2">
                  <ZoomIn className="w-4 h-4" />
                  Zoom
                </Label>
                <span className="font-mono text-xs text-[#FFD60A] font-bold">{zoom}%</span>
              </div>
              <Slider
                value={[zoom]}
                onValueChange={(v) => { setZoom(v[0]); setModified(true); }}
                min={50}
                max={200}
                step={1}
                className="cursor-pointer"
                data-testid="zoom-slider"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-4 border-t border-[#27272A]">
              <Button
                onClick={handleReset}
                variant="outline"
                className="flex-1 bg-transparent border-[#27272A] text-[#A1A1AA] hover:bg-[#27272A] font-mono text-xs"
                data-testid="reset-btn"
              >
                <Undo className="w-4 h-4 mr-2" />
                RESET
              </Button>
              <Button
                onClick={handleSave}
                disabled={!modified}
                className="flex-1 bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider"
                data-testid="save-edits-btn"
              >
                <Save className="w-4 h-4 mr-2" />
                SAVE CHANGES
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FrameEditor;