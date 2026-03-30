import React, { useState } from 'react';
import { Check, X, Edit3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

const SuggestionDialog = ({ suggestions, onAccept, onReject, onEdit }) => {
  const [selectedSuggestion, setSelectedSuggestion] = useState(suggestions[0]?.name || '');
  const [customInput, setCustomInput] = useState('');
  const [mode, setMode] = useState('select'); // 'select' or 'custom'

  const handleAccept = () => {
    if (mode === 'custom') {
      onEdit(customInput);
    } else {
      const suggestion = suggestions.find(s => s.name === selectedSuggestion);
      onAccept(suggestion);
    }
  };

  return (
    <Dialog open onOpenChange={onReject}>
      <DialogContent className="bg-[#18181B] border border-[#27272A] text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-mono text-[#FFD60A] tracking-wider">AI IDENTIFICATION SUGGESTIONS</DialogTitle>
          <DialogDescription className="text-[#A1A1AA] font-mono text-xs mt-2">
            The AI couldn't confidently identify this item. Here are some suggestions:
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {mode === 'select' ? (
            <>
              <RadioGroup value={selectedSuggestion} onValueChange={setSelectedSuggestion}>
                <div className="space-y-2">
                  {suggestions.map((suggestion, idx) => (
                    <div
                      key={idx}
                      className="flex items-center space-x-3 bg-[#27272A] p-3 border border-[#3F3F46] hover:border-[#FFD60A] transition-colors"
                      data-testid={`suggestion-${idx}`}
                    >
                      <RadioGroupItem value={suggestion.name} id={`suggestion-${idx}`} className="border-[#FFD60A]" />
                      <Label
                        htmlFor={`suggestion-${idx}`}
                        className="flex-1 cursor-pointer"
                      >
                        <div>
                          <p className="font-mono text-sm font-bold text-white">{suggestion.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="font-mono text-[10px] text-[#A1A1AA]">
                              Confidence: {((suggestion.confidence || 0) * 100).toFixed(0)}%
                            </span>
                            {suggestion.material && (
                              <span className="font-mono text-[10px] text-[#3B82F6]">
                                • {suggestion.material}
                              </span>
                            )}
                          </div>
                          {suggestion.uses && (
                            <p className="font-mono text-[10px] text-[#52525B] mt-1">{suggestion.uses}</p>
                          )}
                        </div>
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>

              <Button
                onClick={() => setMode('custom')}
                variant="outline"
                className="w-full bg-transparent border-[#27272A] text-[#A1A1AA] hover:bg-[#27272A] font-mono text-xs"
                data-testid="custom-input-btn"
              >
                <Edit3 className="w-4 h-4 mr-2" />
                PROVIDE CUSTOM DESCRIPTION
              </Button>
            </>
          ) : (
            <>
              <div>
                <Label className="font-mono text-xs text-[#A1A1AA] uppercase tracking-wider">Custom Description</Label>
                <Input
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Enter your own description..."
                  className="bg-[#27272A] border-[#27272A] text-white font-mono mt-2"
                  data-testid="custom-description-input"
                />
              </div>
              <Button
                onClick={() => setMode('select')}
                variant="outline"
                className="w-full bg-transparent border-[#27272A] text-[#A1A1AA] hover:bg-[#27272A] font-mono text-xs"
              >
                BACK TO SUGGESTIONS
              </Button>
            </>
          )}

          <div className="flex gap-2 pt-4 border-t border-[#27272A]">
            <Button
              onClick={handleAccept}
              disabled={mode === 'custom' && !customInput}
              className="flex-1 bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider"
              data-testid="accept-suggestion-btn"
            >
              <Check className="w-4 h-4 mr-2" />
              ACCEPT
            </Button>
            <Button
              onClick={onReject}
              variant="outline"
              className="bg-transparent border-[#27272A] text-[#A1A1AA] hover:bg-[#27272A] font-mono text-xs"
              data-testid="reject-suggestion-btn"
            >
              <X className="w-4 h-4 mr-2" />
              REJECT
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SuggestionDialog;