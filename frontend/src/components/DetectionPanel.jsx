import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const MATERIAL_TAG_STYLES = {
  concrete: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  wood: 'bg-[#451A03] text-[#F59E0B] border-[#78350F]',
  steel: 'bg-[#1E3A8A] text-[#60A5FA] border-[#1E40AF]',
  glass: 'bg-[#083344] text-[#22D3EE] border-[#164E63]',
  hvac: 'bg-[#4C1D95] text-[#A78BFA] border-[#5B21B6]',
  electrical: 'bg-[#713F12] text-[#FACC15] border-[#854D0E]',
  plumbing: 'bg-[#064E3B] text-[#34D399] border-[#065F46]',
  brick: 'bg-[#7C2D12] text-[#FB923C] border-[#9A3412]',
  insulation: 'bg-[#701A75] text-[#E879F9] border-[#86198F]',
  drywall: 'bg-[#1E293B] text-[#CBD5E1] border-[#334155]',
  aluminum: 'bg-[#1E40AF] text-[#93C5FD] border-[#1E3A8A]',
  copper: 'bg-[#92400E] text-[#FBBF24] border-[#B45309]',
  pvc: 'bg-[#065F46] text-[#6EE7B7] border-[#047857]'
};

const MaterialTag = ({ material }) => {
  const style = MATERIAL_TAG_STYLES[material?.toLowerCase()] || 'bg-[#27272A] text-[#A1A1AA] border-[#3F3F46]';
  
  return (
    <span className={`inline-flex px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider border ${style}`}>
      {material || 'N/A'}
    </span>
  );
};

const DetectionPanel = ({ analysis, aggregated, calibration }) => {
  const components = analysis?.components || [];
  const materials = aggregated?.materials || [];
  
  return (
    <div className="flex-1 flex flex-col overflow-hidden" data-testid="detection-panel">
      <Tabs defaultValue="components" className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-[#18181B] border-b border-[#27272A] px-4">
          <TabsList className="bg-transparent w-full justify-start h-12 p-0 gap-0">
            <TabsTrigger 
              value="components" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#FFD60A] data-[state=active]:bg-transparent font-mono text-xs tracking-widest"
              data-testid="tab-components"
            >
              COMPONENTS
            </TabsTrigger>
            <TabsTrigger 
              value="materials" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#FFD60A] data-[state=active]:bg-transparent font-mono text-xs tracking-widest"
              data-testid="tab-materials"
            >
              MATERIALS
            </TabsTrigger>
            <TabsTrigger 
              value="summary" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#FFD60A] data-[state=active]:bg-transparent font-mono text-xs tracking-widest"
              data-testid="tab-summary"
            >
              SUMMARY
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="components" className="flex-1 overflow-y-auto custom-scrollbar mt-0 p-4">
          {components.length === 0 ? (
            <div className="text-center text-[#52525B] py-8">
              <p className="font-mono text-xs tracking-wider">NO COMPONENTS DETECTED</p>
            </div>
          ) : (
            <div className="space-y-2">
              {components.map((comp, idx) => (
                <div 
                  key={idx} 
                  className="bg-[#18181B] border border-[#27272A] p-3 hover:bg-[#27272A]/50 transition-colors"
                  data-testid={`component-item-${idx}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-mono text-sm font-bold text-white uppercase tracking-wide">
                        {comp.name}
                      </h4>
                      <p className="font-mono text-[10px] text-[#A1A1AA] tracking-wider mt-0.5">
                        {comp.category}
                      </p>
                    </div>
                    <MaterialTag material={comp.material} />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="font-mono text-[10px] text-[#52525B] uppercase tracking-wider">Condition</span>
                      <p className="font-mono text-white mt-0.5">{comp.condition || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="font-mono text-[10px] text-[#52525B] uppercase tracking-wider">Confidence</span>
                      <p className="font-mono text-[#FFD60A] mt-0.5 font-bold">{((comp.confidence || 0) * 100).toFixed(0)}%</p>
                    </div>
                  </div>

                  {(comp.calibrated_width_inches || comp.estimated_width_inches) && (
                    <div className="mt-3 pt-2 border-t border-[#27272A]">
                      <span className="font-mono text-[10px] text-[#52525B] uppercase tracking-wider">Dimensions</span>
                      <div className="flex gap-4 mt-1">
                        <p className="font-mono text-white text-xs">
                          W: <span className="text-[#FFD60A] font-bold">
                            {comp.calibrated_width_inches || comp.estimated_width_inches}"
                          </span>
                        </p>
                        {(comp.calibrated_height_inches || comp.estimated_height_inches) && (
                          <p className="font-mono text-white text-xs">
                            H: <span className="text-[#FFD60A] font-bold">
                              {comp.calibrated_height_inches || comp.estimated_height_inches}"
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {comp.characteristics && (
                    <p className="text-[10px] text-[#A1A1AA] mt-2 leading-relaxed">
                      {comp.characteristics}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="materials" className="flex-1 overflow-y-auto custom-scrollbar mt-0 p-4">
          {materials.length === 0 ? (
            <div className="text-center text-[#52525B] py-8">
              <p className="font-mono text-xs tracking-wider">NO MATERIALS DATA</p>
            </div>
          ) : (
            <div className="space-y-2">
              {materials.map((mat, idx) => (
                <div 
                  key={idx}
                  className="bg-[#18181B] border border-[#27272A] p-3"
                  data-testid={`material-item-${idx}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <MaterialTag material={mat.material} />
                    <span className="font-mono text-xs text-[#FFD60A] font-bold">
                      {mat.count} occurrences
                    </span>
                  </div>
                  <div className="w-full bg-[#27272A] h-2 rounded-none overflow-hidden">
                    <div 
                      className="bg-[#FFD60A] h-full transition-all duration-300"
                      style={{ width: `${mat.percentage || 0}%` }}
                    />
                  </div>
                  <p className="font-mono text-[10px] text-[#A1A1AA] mt-1">
                    {(mat.percentage || 0).toFixed(1)}% of detected materials
                  </p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="summary" className="flex-1 overflow-y-auto custom-scrollbar mt-0 p-4">
          <div className="space-y-4">
            <div className="bg-[#18181B] border border-[#27272A] p-4">
              <h4 className="font-mono text-xs text-[#52525B] uppercase tracking-wider mb-3">Analysis Overview</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-mono text-2xl font-bold text-[#FFD60A]">{aggregated?.unique_components || 0}</p>
                  <p className="font-mono text-[10px] text-[#A1A1AA] mt-1 tracking-wider">UNIQUE COMPONENTS</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-[#3B82F6]">{aggregated?.total_frames_analyzed || 0}</p>
                  <p className="font-mono text-[10px] text-[#A1A1AA] mt-1 tracking-wider">FRAMES ANALYZED</p>
                </div>
              </div>
            </div>

            {calibration && (
              <div className="bg-[#18181B] border border-[#27272A] p-4">
                <h4 className="font-mono text-xs text-[#52525B] uppercase tracking-wider mb-3">Calibration</h4>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-mono text-[#A1A1AA]">Reference</span>
                    <span className="font-mono text-white font-bold">{calibration.reference_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-mono text-[#A1A1AA]">Focal Length</span>
                    <span className="font-mono text-[#FFD60A] font-bold">{calibration.focal_length?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-mono text-[#A1A1AA]">Pixels/Inch</span>
                    <span className="font-mono text-[#FFD60A] font-bold">{calibration.pixels_per_inch?.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DetectionPanel;