import React from 'react';

const VideoPlayer = ({ frame, analysis, calibration }) => {
  if (!frame) {
    return (
      <div className="h-full flex items-center justify-center text-[#52525B]">
        <p className="font-mono text-sm tracking-wider">NO FRAME SELECTED</p>
      </div>
    );
  }

  const components = analysis?.components || [];

  return (
    <div className="h-full w-full relative bg-black overflow-hidden" data-testid="video-player">
      {/* Frame Image */}
      <div className="h-full w-full flex items-center justify-center">
        <img
          src="https://images.pexels.com/photos/15532135/pexels-photo-15532135.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
          alt="Construction frame"
          className="max-h-full max-w-full object-contain"
        />
      </div>

      {/* Bounding Boxes Overlay */}
      {components.length > 0 && (
        <div className="absolute inset-0 pointer-events-none">
          {components.slice(0, 8).map((comp, idx) => {
            const bbox = comp.bounding_box || {};
            const x = bbox.x || (10 + idx * 8);
            const y = bbox.y || (15 + idx * 7);
            const width = bbox.width || 15;
            const height = bbox.height || 8;

            return (
              <div key={idx}>
                {/* Bounding Box */}
                <div
                  className="bounding-box"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: `${width}%`,
                    height: `${height}%`
                  }}
                  data-testid={`bounding-box-${idx}`}
                />
                
                {/* Measurement Label */}
                <div
                  className="measurement-label"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    transform: 'translateY(-100%)'
                  }}
                  data-testid={`measurement-label-${idx}`}
                >
                  {comp.name.toUpperCase()} • {comp.material || 'N/A'} •
                  {comp.calibrated_width_inches 
                    ? ` ${comp.calibrated_width_inches}"` 
                    : comp.estimated_width_inches 
                    ? ` ~${comp.estimated_width_inches}"` 
                    : ' N/A'}
                </div>
              </div>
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
    </div>
  );
};

export default VideoPlayer;