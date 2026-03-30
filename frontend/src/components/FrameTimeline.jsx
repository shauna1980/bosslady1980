import React from 'react';

const FrameTimeline = ({ frames, currentFrame, onFrameSelect }) => {
  return (
    <div className="flex overflow-x-auto gap-2 p-4 bg-[#18181B] custom-scrollbar border-t border-[#27272A]" data-testid="frame-timeline">
      {frames.map((frame, idx) => {
        const isActive = idx === currentFrame;
        const hasAnalysis = frame.analysis && frame.analysis.components?.length > 0;
        
        return (
          <div
            key={idx}
            onClick={() => onFrameSelect(idx)}
            className={`
              h-16 w-28 bg-[#27272A] border flex-shrink-0 relative cursor-pointer 
              transition-all duration-200 hover:border-[#FFD60A]
              ${isActive ? 'border-[#FFD60A] ring-1 ring-[#FFD60A]' : 'border-[#27272A]'}
            `}
            data-testid={`frame-thumb-${idx}`}
          >
            <img
              src={"https://images.pexels.com/photos/392031/pexels-photo-392031.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=100&w=150"}
              alt={`Frame ${idx}`}
              className="w-full h-full object-cover opacity-60"
            />
            
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40">
              <span className="font-mono text-[10px] text-white font-bold tracking-widest">
                #{String(idx).padStart(3, '0')}
              </span>
              {hasAnalysis && (
                <span className="font-mono text-[8px] text-[#FFD60A] mt-1 font-bold">
                  ✓ ANALYZED
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default FrameTimeline;