import React, { useState } from 'react';
import { Plus, Mic, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import axios from 'axios';
import { toast } from 'sonner';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CATEGORIES = ['STRUCTURAL', 'MEP', 'ENVELOPE', 'DOORS_WINDOWS', 'FINISHES'];
const CONDITIONS = ['GOOD', 'FAIR', 'NEEDS_REPAIR', 'DAMAGE'];
const MATERIALS = ['concrete', 'steel', 'wood', 'brick', 'drywall', 'glass', 'insulation', 'aluminum', 'copper', 'pvc'];

const ManualAnnotation = ({ videoId, frameIndex, boundingBox, onClose, onSave }) => {
  const [componentName, setComponentName] = useState('');
  const [category, setCategory] = useState('STRUCTURAL');
  const [material, setMaterial] = useState('steel');
  const [condition, setCondition] = useState('GOOD');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition
  } = useSpeechRecognition();

  const handleVoiceInput = () => {
    if (listening) {
      SpeechRecognition.stopListening();
      if (transcript) {
        setNotes(prev => prev ? `${prev} ${transcript}` : transcript);
        resetTranscript();
      }
    } else {
      SpeechRecognition.startListening({ continuous: true });
    }
  };

  const handleSave = async () => {
    if (!componentName) {
      toast.error('Component name is required');
      return;
    }

    setSaving(true);

    try {
      const response = await axios.post(
        `${API}/manual-annotation/${videoId}/${frameIndex}`,
        {
          component_name: componentName,
          category,
          material,
          condition,
          bounding_box: boundingBox,
          user_notes: notes,
          voice_input: transcript || null
        }
      );

      toast.success('Manual annotation saved');
      onSave(response.data.component);
      onClose();
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save annotation');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="bg-[#18181B] border border-[#27272A] text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="font-mono text-[#FFD60A] tracking-wider">ADD MANUAL ANNOTATION</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div>
            <Label className="font-mono text-xs text-[#A1A1AA] uppercase tracking-wider">Component Name</Label>
            <Input
              value={componentName}
              onChange={(e) => setComponentName(e.target.value)}
              placeholder="e.g., Steel Beam, HVAC Duct"
              className="bg-[#27272A] border-[#27272A] text-white font-mono mt-1"
              data-testid="component-name-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="font-mono text-xs text-[#A1A1AA] uppercase tracking-wider">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="bg-[#27272A] border-[#27272A] text-white font-mono mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#27272A] border-[#3F3F46] text-white">
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat} className="font-mono text-xs focus:bg-[#3F3F46]">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="font-mono text-xs text-[#A1A1AA] uppercase tracking-wider">Material</Label>
              <Select value={material} onValueChange={setMaterial}>
                <SelectTrigger className="bg-[#27272A] border-[#27272A] text-white font-mono mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#27272A] border-[#3F3F46] text-white">
                  {MATERIALS.map(mat => (
                    <SelectItem key={mat} value={mat} className="font-mono text-xs focus:bg-[#3F3F46]">
                      {mat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="font-mono text-xs text-[#A1A1AA] uppercase tracking-wider">Condition</Label>
            <Select value={condition} onValueChange={setCondition}>
              <SelectTrigger className="bg-[#27272A] border-[#27272A] text-white font-mono mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#27272A] border-[#3F3F46] text-white">
                {CONDITIONS.map(cond => (
                  <SelectItem key={cond} value={cond} className="font-mono text-xs focus:bg-[#3F3F46]">
                    {cond}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <Label className="font-mono text-xs text-[#A1A1AA] uppercase tracking-wider">Notes</Label>
              {browserSupportsSpeechRecognition && (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleVoiceInput}
                  className={`h-6 px-2 font-mono text-[10px] ${
                    listening 
                      ? 'bg-[#EF4444] hover:bg-[#DC2626]' 
                      : 'bg-[#3B82F6] hover:bg-[#2563EB]'
                  } text-white`}
                  data-testid="voice-input-btn"
                >
                  <Mic className="w-3 h-3 mr-1" />
                  {listening ? 'STOP' : 'VOICE'}
                </Button>
              )}
            </div>
            <Textarea
              value={listening ? `${notes} ${transcript}` : notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any additional details..."
              className="bg-[#27272A] border-[#27272A] text-white font-mono text-xs min-h-20"
              data-testid="notes-textarea"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider"
              data-testid="save-annotation-btn"
            >
              {saving ? 'SAVING...' : (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  SAVE ANNOTATION
                </>
              )}
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
              className="bg-transparent border-[#27272A] text-[#A1A1AA] hover:bg-[#27272A] font-mono text-xs"
              data-testid="cancel-annotation-btn"
            >
              <X className="w-4 h-4 mr-2" />
              CANCEL
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ManualAnnotation;