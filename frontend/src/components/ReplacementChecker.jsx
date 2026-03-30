import React, { useState, useRef } from 'react';
import { Upload, CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CompatibilityStatus = {
  COMPATIBLE: 'compatible',
  INCOMPATIBLE: 'incompatible',
  NEEDS_ADAPTER: 'needs_adapter',
  UNKNOWN: 'unknown'
};

const ReplacementChecker = ({ currentFixture, onClose }) => {
  const [replacementImage, setReplacementImage] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [compatibility, setCompatibility] = useState(null);
  const fileInputRef = useRef(null);

  const handleImageSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setReplacementImage(URL.createObjectURL(file));
    setAnalyzing(true);

    try {
      const formData = new FormData();
      formData.append('replacement_image', file);
      formData.append('current_fixture', JSON.stringify(currentFixture));

      const response = await axios.post(`${API}/check-replacement-compatibility`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setCompatibility(response.data);
      
      if (response.data.overall_compatibility === CompatibilityStatus.COMPATIBLE) {
        toast.success('✓ This replacement will work!');
      } else if (response.data.overall_compatibility === CompatibilityStatus.INCOMPATIBLE) {
        toast.error('✗ This replacement won\'t fit');
      } else {
        toast.warning('⚠ May need adapters or modifications');
      }
    } catch (error) {
      console.error('Compatibility check error:', error);
      toast.error('Failed to analyze compatibility');
    } finally {
      setAnalyzing(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case CompatibilityStatus.COMPATIBLE:
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case CompatibilityStatus.INCOMPATIBLE:
        return <XCircle className="w-5 h-5 text-red-400" />;
      case CompatibilityStatus.NEEDS_ADAPTER:
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      default:
        return <Info className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case CompatibilityStatus.COMPATIBLE:
        return 'border-green-400 bg-green-400/10';
      case CompatibilityStatus.INCOMPATIBLE:
        return 'border-red-400 bg-red-400/10';
      case CompatibilityStatus.NEEDS_ADAPTER:
        return 'border-yellow-400 bg-yellow-400/10';
      default:
        return 'border-gray-600 bg-gray-600/10';
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="bg-[#18181B] border border-[#27272A] text-white max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-mono text-[#FFD60A] tracking-wider text-lg">
            REPLACEMENT COMPATIBILITY CHECKER
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 mt-4">
          {/* Current Fixture */}
          <div className="space-y-2">
            <Label className="font-mono text-xs text-[#A1A1AA] uppercase tracking-wider">Current Fixture</Label>
            <div className="bg-[#27272A] border border-[#3F3F46] p-4 space-y-2">
              <div className="text-xs font-mono space-y-1">
                <p><span className="text-[#52525B]">Brand:</span> <span className="text-white font-bold">{currentFixture?.brand || 'Unknown'}</span></p>
                <p><span className="text-[#52525B]">Type:</span> <span className="text-white">{currentFixture?.type || 'Faucet'}</span></p>
                <p><span className="text-[#52525B]">Configuration:</span> <span className="text-white">{currentFixture?.configuration || 'Not detected'}</span></p>
                <p><span className="text-[#52525B]">Mounting:</span> <span className="text-white">{currentFixture?.mounting_type || 'Not detected'}</span></p>
                {currentFixture?.hole_spacing && (
                  <p><span className="text-[#52525B]">Hole Spacing:</span> <span className="text-[#FFD60A] font-bold">{currentFixture.hole_spacing}"</span></p>
                )}
                {currentFixture?.spout_reach && (
                  <p><span className="text-[#52525B]">Spout Reach:</span> <span className="text-white">{currentFixture.spout_reach}"</span></p>
                )}
                {currentFixture?.deck_thickness && (
                  <p><span className="text-[#52525B]">Deck Thickness:</span> <span className="text-white">{currentFixture.deck_thickness}"</span></p>
                )}
              </div>
            </div>
          </div>

          {/* Replacement Upload */}
          <div className="space-y-2">
            <Label className="font-mono text-xs text-[#A1A1AA] uppercase tracking-wider">Upload Replacement Photo</Label>
            <div 
              className="bg-[#27272A] border border-[#3F3F46] p-4 h-64 flex items-center justify-center cursor-pointer hover:border-[#FFD60A] transition-colors"
              onClick={() => fileInputRef.current?.click()}
              data-testid="upload-replacement-zone"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
              
              {analyzing ? (
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD60A] mx-auto mb-3"></div>
                  <p className="font-mono text-xs text-[#A1A1AA]">Analyzing compatibility...</p>
                </div>
              ) : replacementImage ? (
                <img src={replacementImage} alt="Replacement" className="max-h-full max-w-full object-contain" />
              ) : (
                <div className="text-center">
                  <Upload className="w-12 h-12 text-[#52525B] mx-auto mb-3" />
                  <p className="font-mono text-xs text-[#A1A1AA]">Click to upload photo</p>
                  <p className="font-mono text-[10px] text-[#52525B] mt-1">of potential replacement</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Compatibility Results */}
        {compatibility && (
          <div className="mt-6 space-y-4">
            {/* Overall Status */}
            <div className={`border-2 p-4 ${getStatusColor(compatibility.overall_compatibility)}`}>
              <div className="flex items-center gap-3 mb-3">
                {getStatusIcon(compatibility.overall_compatibility)}
                <h3 className="font-mono text-lg font-bold uppercase tracking-wide">
                  {compatibility.overall_compatibility === CompatibilityStatus.COMPATIBLE && 'Compatible - Will Work!'}
                  {compatibility.overall_compatibility === CompatibilityStatus.INCOMPATIBLE && 'Incompatible - Won\'t Fit'}
                  {compatibility.overall_compatibility === CompatibilityStatus.NEEDS_ADAPTER && 'May Work with Modifications'}
                </h3>
              </div>
              <p className="font-mono text-xs text-[#A1A1AA] leading-relaxed">
                {compatibility.summary}
              </p>
            </div>

            {/* Detailed Checks */}
            <div className="grid grid-cols-2 gap-3">
              {compatibility.checks && compatibility.checks.map((check, idx) => (
                <div 
                  key={idx}
                  className={`border p-3 ${getStatusColor(check.status)}`}
                  data-testid={`check-${idx}`}
                >
                  <div className="flex items-start gap-2 mb-2">
                    {getStatusIcon(check.status)}
                    <div className="flex-1">
                      <h4 className="font-mono text-xs font-bold uppercase tracking-wide">
                        {check.name}
                      </h4>
                      <p className="font-mono text-[10px] text-[#A1A1AA] mt-1">
                        {check.details}
                      </p>
                      {check.recommendation && (
                        <p className="font-mono text-[10px] text-[#FFD60A] mt-2 font-bold">
                          → {check.recommendation}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Shopping List / What You Need */}
            {compatibility.required_items && compatibility.required_items.length > 0 && (
              <div className="bg-[#27272A] border border-[#3F3F46] p-4">
                <h4 className="font-mono text-xs text-[#52525B] uppercase tracking-wider mb-3">
                  What You'll Need
                </h4>
                <ul className="space-y-1">
                  {compatibility.required_items.map((item, idx) => (
                    <li key={idx} className="font-mono text-xs text-white flex items-start gap-2">
                      <span className="text-[#FFD60A]">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2 mt-6 pt-4 border-t border-[#27272A]">
          <Button
            onClick={onClose}
            className="flex-1 bg-[#27272A] hover:bg-[#3F3F46] text-white font-mono text-xs"
          >
            CLOSE
          </Button>
          {compatibility && compatibility.overall_compatibility === CompatibilityStatus.COMPATIBLE && (
            <Button
              className="flex-1 bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider"
              data-testid="proceed-btn"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              PROCEED WITH THIS REPLACEMENT
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReplacementChecker;
