import React, { useState } from 'react';
import { Ruler, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const REFERENCE_OBJECTS = [
  { value: 'standard_brick', label: 'Standard Brick', width: 3.625 },
  { value: 'standard_door', label: 'Standard Door', width: 36 },
  { value: '2x4_lumber', label: '2x4 Lumber', width: 3.5 },
  { value: 'custom', label: 'Custom Object', width: 12 }
];

const CalibrationControl = ({ onApplyCalibration }) => {
  const [referenceType, setReferenceType] = useState('standard_brick');
  const [knownWidth, setKnownWidth] = useState(3.625);
  const [pixelWidth, setPixelWidth] = useState(100);
  const [applying, setApplying] = useState(false);

  const handleReferenceChange = (value) => {
    setReferenceType(value);
    const ref = REFERENCE_OBJECTS.find(r => r.value === value);
    if (ref) setKnownWidth(ref.width);
  };

  const handleApplyCalibration = async () => {
    setApplying(true);
    
    try {
      const response = await axios.post(`${API}/calibrate`, {
        reference_object_type: referenceType,
        known_width_inches: parseFloat(knownWidth),
        pixel_width: parseInt(pixelWidth),
        known_distance_inches: 24
      });

      onApplyCalibration(response.data);
    } catch (error) {
      console.error('Calibration error:', error);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="bg-[#18181B] border-b border-[#27272A] p-4" data-testid="calibration-control">
      <div className="flex items-center gap-2 mb-3">
        <Ruler className="w-4 h-4 text-[#FFD60A]" strokeWidth={1.5} />
        <h3 className="font-mono text-xs text-[#A1A1AA] uppercase tracking-widest">Reference Calibration</h3>
      </div>

      <div className="space-y-2">
        <Select value={referenceType} onValueChange={handleReferenceChange}>
          <SelectTrigger 
            className="w-full bg-[#27272A] border-[#27272A] text-white font-mono text-xs rounded-none"
            data-testid="reference-type-select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-[#27272A] border-[#3F3F46] text-white rounded-none">
            {REFERENCE_OBJECTS.map(ref => (
              <SelectItem 
                key={ref.value} 
                value={ref.value}
                className="font-mono text-xs focus:bg-[#3F3F46] focus:text-white"
              >
                {ref.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="font-mono text-[10px] text-[#52525B] uppercase tracking-wider block mb-1">
              Width (in)
            </label>
            <Input
              type="number"
              step="0.1"
              value={knownWidth}
              onChange={(e) => setKnownWidth(e.target.value)}
              className="bg-[#27272A] border-[#27272A] text-white font-mono text-xs rounded-none"
              data-testid="known-width-input"
            />
          </div>
          <div>
            <label className="font-mono text-[10px] text-[#52525B] uppercase tracking-wider block mb-1">
              Pixels
            </label>
            <Input
              type="number"
              value={pixelWidth}
              onChange={(e) => setPixelWidth(e.target.value)}
              className="bg-[#27272A] border-[#27272A] text-white font-mono text-xs rounded-none"
              data-testid="pixel-width-input"
            />
          </div>
        </div>

        <Button
          onClick={handleApplyCalibration}
          disabled={applying}
          className="w-full bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider rounded-none"
          data-testid="apply-calibration-btn"
        >
          {applying ? (
            <>APPLYING...</>
          ) : (
            <>
              <Check className="w-4 h-4 mr-2" />
              APPLY CALIBRATION
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default CalibrationControl;