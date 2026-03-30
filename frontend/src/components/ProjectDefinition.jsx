import React, { useState } from 'react';
import { ArrowRight, CheckCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// Project templates for each role
const PROJECT_TEMPLATES = {
  builder: [
    { id: 'add_space', label: 'Add/Extend Room', requiresRoom: true, requiresMeasurement: true },
    { id: 'bathroom_remodel', label: 'Bathroom Remodel', requiresRoom: true },
    { id: 'kitchen_remodel', label: 'Kitchen Remodel', requiresRoom: true },
    { id: 'basement_finish', label: 'Finish Basement', requiresRoom: false },
    { id: 'add_bedroom', label: 'Add Bedroom', requiresRoom: false },
    { id: 'add_bathroom', label: 'Add Bathroom', requiresRoom: false },
    { id: 'deck_addition', label: 'Add Deck/Patio', requiresRoom: false },
    { id: 'garage_conversion', label: 'Garage Conversion', requiresRoom: true },
    { id: 'custom', label: 'Custom Project', requiresRoom: true }
  ],
  homeowner: [
    { id: 'move_out', label: 'Moving Out - Full Inventory', requiresRoom: false },
    { id: 'insurance_claim', label: 'Insurance Claim Documentation', requiresRoom: false },
    { id: 'estate_inventory', label: 'Estate Inventory', requiresRoom: false },
    { id: 'room_specific', label: 'Document Specific Room', requiresRoom: true }
  ],
  estimator: [
    { id: 'pre_sale', label: 'Pre-Sale Property Assessment', requiresRoom: false },
    { id: 'appraisal', label: 'Property Appraisal', requiresRoom: false },
    { id: 'damage_assessment', label: 'Damage Assessment', requiresRoom: true },
    { id: 'renovation_value', label: 'Post-Renovation Value', requiresRoom: false }
  ],
  architect: [
    { id: 'renovation_design', label: 'Renovation Design Plan', requiresRoom: true },
    { id: 'space_analysis', label: 'Spatial Analysis', requiresRoom: true },
    { id: 'material_assessment', label: 'Material Assessment', requiresRoom: true },
    { id: 'historical_documentation', label: 'Historical Documentation', requiresRoom: false }
  ],
  zoning: [
    { id: 'code_inspection', label: 'Code Compliance Inspection', requiresRoom: false },
    { id: 'permit_application', label: 'Permit Application Documentation', requiresRoom: true },
    { id: 'variance_request', label: 'Variance Request', requiresRoom: true },
    { id: 'occupancy_permit', label: 'Certificate of Occupancy', requiresRoom: false }
  ]
};

const ROOM_TYPES = [
  'Master Bedroom',
  'Guest Bedroom',
  'Bedroom 2',
  'Bedroom 3',
  'Living Room',
  'Family Room',
  'Kitchen',
  'Dining Room',
  'Master Bathroom',
  'Guest Bathroom',
  'Half Bath',
  'Basement',
  'Garage',
  'Attic',
  'Laundry Room',
  'Office',
  'Other'
];

const ProjectDefinition = ({ userRole, onDefineProject, onSkip }) => {
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');
  const [measurement, setMeasurement] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [step, setStep] = useState(1);

  const projects = PROJECT_TEMPLATES[userRole] || [];
  const currentProject = projects.find(p => p.id === selectedProject);

  const handleNext = () => {
    if (step === 1 && selectedProject) {
      if (currentProject?.requiresRoom || currentProject?.requiresMeasurement) {
        setStep(2);
      } else {
        handleComplete();
      }
    }
  };

  const handleComplete = () => {
    const projectContext = {
      role: userRole,
      projectType: selectedProject,
      projectLabel: currentProject?.label,
      room: selectedRoom || null,
      measurement: measurement || null,
      customDescription: customDescription || null,
      timestamp: new Date().toISOString()
    };
    
    onDefineProject(projectContext);
  };

  return (
    <Dialog open onOpenChange={onSkip}>
      <DialogContent className=\"bg-[#18181B] border border-[#27272A] text-white max-w-2xl\">
        <DialogHeader>
          <DialogTitle className=\"font-mono text-[#FFD60A] tracking-wider text-lg\">
            DEFINE YOUR PROJECT
          </DialogTitle>
          <DialogDescription className=\"text-[#A1A1AA] font-mono text-xs mt-2\">
            Help us tailor the analysis to your specific needs. Step {step} of 2.
          </DialogDescription>
        </DialogHeader>

        <div className=\"mt-4 space-y-4\">
          {step === 1 && (
            <>
              <div>
                <Label className=\"font-mono text-xs text-[#A1A1AA] uppercase tracking-wider mb-2 block\">
                  What are you planning to do?
                </Label>
                <Select value={selectedProject} onValueChange={setSelectedProject}>
                  <SelectTrigger 
                    className=\"bg-[#27272A] border-[#27272A] text-white font-mono\"
                    data-testid=\"project-type-select\"
                  >
                    <SelectValue placeholder=\"Select project type...\" />
                  </SelectTrigger>
                  <SelectContent className=\"bg-[#27272A] border-[#3F3F46] text-white max-h-80\">
                    {projects.map(project => (
                      <SelectItem 
                        key={project.id} 
                        value={project.id}
                        className=\"font-mono text-sm focus:bg-[#3F3F46] focus:text-white\"
                      >
                        {project.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedProject === 'custom' && (
                <div>
                  <Label className=\"font-mono text-xs text-[#A1A1AA] uppercase tracking-wider mb-2 block\">
                    Describe your project
                  </Label>
                  <Input
                    value={customDescription}
                    onChange={(e) => setCustomDescription(e.target.value)}
                    placeholder=\"e.g., Remove wall between kitchen and dining room\"
                    className=\"bg-[#27272A] border-[#27272A] text-white font-mono\"
                    data-testid=\"custom-project-input\"
                  />
                </div>
              )}
            </>
          )}

          {step === 2 && (
            <>
              {currentProject?.requiresRoom && (
                <div>
                  <Label className=\"font-mono text-xs text-[#A1A1AA] uppercase tracking-wider mb-2 block\">
                    Which room/area?
                  </Label>
                  <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                    <SelectTrigger 
                      className=\"bg-[#27272A] border-[#27272A] text-white font-mono\"
                      data-testid=\"room-select\"
                    >
                      <SelectValue placeholder=\"Select room...\" />
                    </SelectTrigger>
                    <SelectContent className=\"bg-[#27272A] border-[#3F3F46] text-white max-h-80\">
                      {ROOM_TYPES.map(room => (
                        <SelectItem 
                          key={room} 
                          value={room}
                          className=\"font-mono text-sm focus:bg-[#3F3F46] focus:text-white\"
                        >
                          {room}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {currentProject?.requiresMeasurement && (
                <div>
                  <Label className=\"font-mono text-xs text-[#A1A1AA] uppercase tracking-wider mb-2 block\">
                    How much space to add/extend? (in feet)
                  </Label>
                  <Input
                    type=\"number\"
                    value={measurement}
                    onChange={(e) => setMeasurement(e.target.value)}
                    placeholder=\"e.g., 6\"
                    className=\"bg-[#27272A] border-[#27272A] text-white font-mono\"
                    data-testid=\"measurement-input\"
                  />
                  <p className=\"text-[10px] text-[#52525B] font-mono mt-1\">
                    AI will calculate new square footage and code requirements
                  </p>
                </div>
              )}
            </>
          )}

          {/* Project Summary Preview */}
          {selectedProject && (
            <div className=\"bg-[#27272A] border border-[#3F3F46] p-4 mt-4\">
              <p className=\"font-mono text-[10px] text-[#52525B] uppercase tracking-wider mb-2\">
                Project Summary
              </p>
              <div className=\"space-y-1 text-xs font-mono text-white\">
                <p><span className=\"text-[#A1A1AA]\">Project:</span> {currentProject?.label}</p>
                {selectedRoom && <p><span className=\"text-[#A1A1AA]\">Room:</span> {selectedRoom}</p>}
                {measurement && <p><span className=\"text-[#A1A1AA]\">Extension:</span> {measurement} feet</p>}
                {customDescription && <p><span className=\"text-[#A1A1AA]\">Details:</span> {customDescription}</p>}
              </div>
            </div>
          )}
        </div>

        <div className=\"flex gap-2 mt-6 pt-4 border-t border-[#27272A]\">
          {step === 1 ? (
            <>
              <Button
                onClick={onSkip}
                variant=\"outline\"
                className=\"flex-1 bg-transparent border-[#27272A] text-[#A1A1AA] hover:bg-[#27272A] font-mono text-xs\"
                data-testid=\"skip-project-btn\"
              >
                SKIP - ANALYZE WITHOUT CONTEXT
              </Button>
              <Button
                onClick={handleNext}
                disabled={!selectedProject}
                className=\"flex-1 bg-[#3B82F6] hover:bg-[#2563EB] text-white font-mono text-xs tracking-wider\"
                data-testid=\"next-step-btn\"
              >
                {currentProject?.requiresRoom || currentProject?.requiresMeasurement ? (
                  <>
                    NEXT STEP <ArrowRight className=\"w-4 h-4 ml-2\" />
                  </>
                ) : (
                  <>
                    <CheckCircle className=\"w-4 h-4 mr-2\" />
                    START ANALYSIS
                  </>
                )}
              </Button>
            </>
          ) : (
            <>
              <Button
                onClick={() => setStep(1)}
                variant=\"outline\"
                className=\"bg-transparent border-[#27272A] text-[#A1A1AA] hover:bg-[#27272A] font-mono text-xs\"
              >
                BACK
              </Button>
              <Button
                onClick={handleComplete}
                disabled={currentProject?.requiresRoom && !selectedRoom}
                className=\"flex-1 bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider\"
                data-testid=\"start-analysis-btn\"
              >
                <CheckCircle className=\"w-4 h-4 mr-2\" />
                START ANALYSIS
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProjectDefinition;
