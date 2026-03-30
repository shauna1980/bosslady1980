import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const CONDITION_COLORS = {
  EXCELLENT: 'text-green-400',
  GOOD: 'text-blue-400',
  FAIR: 'text-yellow-400',
  WORN: 'text-orange-400',
  DAMAGED: 'text-red-400'
};

const VALUE_COLORS = {
  BUDGET: 'text-gray-400',
  'MID-RANGE': 'text-blue-400',
  'HIGH-END': 'text-purple-400',
  LUXURY: 'text-yellow-400'
};

const ItemDetailTooltip = ({ item, children }) => {
  if (!item) return children;

  return (
    <TooltipProvider>
      <Tooltip delayDuration={200}>
        <TooltipTrigger asChild>
          {children}
        </TooltipTrigger>
        <TooltipContent 
          side="right" 
          className="bg-[#18181B] border border-[#FFD60A] text-white p-4 max-w-sm z-50"
          data-testid="item-tooltip"
        >
          <div className="space-y-2">
            {/* Item Name */}
            <h4 className="font-mono text-sm font-bold text-[#FFD60A] uppercase tracking-wide">
              {item.name}
            </h4>

            {/* Category Badge */}
            <div className="flex items-center gap-2">
              <span className="inline-flex px-2 py-0.5 bg-[#27272A] border border-[#3F3F46] text-[10px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                {item.category}
              </span>
              {item.brand && (
                <span className="inline-flex px-2 py-0.5 bg-[#3B82F6] text-white text-[10px] font-mono font-bold">
                  {item.brand}
                </span>
              )}
            </div>

            {/* Condition & Value */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="font-mono text-[10px] text-[#52525B] uppercase">Condition</span>
                <p className={`font-mono font-bold ${CONDITION_COLORS[item.condition] || 'text-white'}`}>
                  {item.condition || 'N/A'}
                </p>
              </div>
              <div>
                <span className="font-mono text-[10px] text-[#52525B] uppercase">Value</span>
                <p className={`font-mono font-bold ${VALUE_COLORS[item.value_category] || 'text-white'}`}>
                  {item.value_category || 'N/A'}
                </p>
              </div>
            </div>

            {/* Material & Color */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="font-mono text-[10px] text-[#52525B] uppercase">Material</span>
                <p className="font-mono text-white">{item.material || 'N/A'}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] text-[#52525B] uppercase">Color</span>
                <p className="font-mono text-white">{item.color || 'N/A'}</p>
              </div>
            </div>

            {/* Size & Age */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="font-mono text-[10px] text-[#52525B] uppercase">Size</span>
                <p className="font-mono text-white">{item.size || 'N/A'}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] text-[#52525B] uppercase">Age</span>
                <p className="font-mono text-white">{item.age || 'N/A'}</p>
              </div>
            </div>

            {/* Features */}
            {item.features && (
              <div className="pt-2 border-t border-[#27272A]">
                <span className="font-mono text-[10px] text-[#52525B] uppercase">Features</span>
                <p className="font-mono text-[10px] text-[#A1A1AA] leading-relaxed mt-1">
                  {item.features}
                </p>
              </div>
            )}

            {/* Damage/Issues */}
            {item.damage && (
              <div className="pt-2 border-t border-[#27272A]">
                <span className="font-mono text-[10px] text-red-400 uppercase">Damage/Issues</span>
                <p className="font-mono text-[10px] text-red-300 leading-relaxed mt-1">
                  {item.damage}
                </p>
              </div>
            )}

            {/* User Notes */}
            {item.user_notes && (
              <div className="pt-2 border-t border-[#27272A]">
                <span className="font-mono text-[10px] text-[#FFD60A] uppercase">User Notes</span>
                <p className="font-mono text-[10px] text-white leading-relaxed mt-1">
                  {item.user_notes}
                </p>
              </div>
            )}

            {/* Confidence */}
            <div className="pt-2 border-t border-[#27272A] flex items-center justify-between">
              <span className="font-mono text-[10px] text-[#52525B] uppercase">AI Confidence</span>
              <span className="font-mono text-xs font-bold text-[#FFD60A]">
                {((item.confidence || 0) * 100).toFixed(0)}%
              </span>
            </div>

            {/* Manual Input Indicator */}
            {item.source === 'manual' && (
              <div className="bg-[#3B82F6]/20 border border-[#3B82F6] px-2 py-1 rounded-none">
                <span className="font-mono text-[10px] text-[#3B82F6] font-bold">✓ MANUALLY ADDED</span>
              </div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default ItemDetailTooltip;