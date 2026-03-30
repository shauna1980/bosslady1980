import React, { useState } from 'react';
import { Users, Home, DollarSign, Ruler, HardHat, Building2, Check } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const USER_ROLES = [
  {
    id: 'homeowner',
    label: 'Homeowner / Resident',
    icon: Home,
    description: 'Complete property inventory - furniture, appliances, decor, personal items',
    focus: 'Every item for insurance, moving, or personal records',
    color: 'text-blue-400'
  },
  {
    id: 'estimator',
    label: 'Property Estimator',
    icon: DollarSign,
    description: 'Value assessment - condition, quality, marketable features, comparables',
    focus: 'Property value, upgrades, condition, market appeal',
    color: 'text-green-400'
  },
  {
    id: 'architect',
    label: 'Architect',
    icon: Building2,
    description: 'Design elements - spatial layout, architectural features, materials, aesthetics',
    focus: 'Room dimensions, design style, architectural details',
    color: 'text-purple-400'
  },
  {
    id: 'builder',
    label: 'Construction Worker / Builder',
    icon: HardHat,
    description: 'Construction specs - square footage, outlets, windows, structural elements',
    focus: 'Measurements, utilities, load-bearing walls, infrastructure',
    color: 'text-orange-400'
  },
  {
    id: 'zoning',
    label: 'Zoning Agent / Inspector',
    icon: Ruler,
    description: 'Code compliance - room sizes, egress, safety features, regulatory requirements',
    focus: 'Square footage, code compliance, safety features',
    color: 'text-red-400'
  }
];

const RoleSelector = ({ onSelectRole, currentRole }) => {
  const [selectedRole, setSelectedRole] = useState(currentRole || 'homeowner');
  const [showDialog, setShowDialog] = useState(!currentRole);

  const handleSelect = () => {
    onSelectRole(selectedRole);
    setShowDialog(false);
  };

  const handleChangeRole = () => {
    setShowDialog(true);
  };

  if (!showDialog && currentRole) {
    // Show compact role indicator
    const role = USER_ROLES.find(r => r.id === currentRole);
    const Icon = role?.icon || Users;
    
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 bg-[#18181B] border border-[#27272A] px-3 py-1.5">
          <Icon className={`w-4 h-4 ${role?.color}`} />
          <span className="font-mono text-xs text-white">{role?.label}</span>
        </div>
        <Button
          onClick={handleChangeRole}
          size="sm"
          variant="outline"
          className="h-7 bg-transparent border-[#27272A] text-[#A1A1AA] hover:bg-[#27272A] font-mono text-xs"
          data-testid="change-role-btn"
        >
          CHANGE
        </Button>
      </div>
    );
  }

  return (
    <Dialog open={showDialog} onOpenChange={setShowDialog}>
      <DialogContent className="bg-[#18181B] border border-[#27272A] text-white max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-mono text-[#FFD60A] tracking-wider text-xl">SELECT YOUR ROLE</DialogTitle>
          <DialogDescription className="text-[#A1A1AA] font-mono text-xs mt-2">
            Choose how you'll be using this property analysis. Different roles detect different aspects.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-3 mt-4">
          {USER_ROLES.map((role) => {
            const Icon = role.icon;
            const isSelected = selectedRole === role.id;
            
            return (
              <div
                key={role.id}
                onClick={() => setSelectedRole(role.id)}
                className={`
                  cursor-pointer p-4 border transition-all duration-200
                  ${isSelected 
                    ? 'border-[#FFD60A] bg-[#FFD60A]/10' 
                    : 'border-[#27272A] hover:border-[#3F3F46] bg-[#27272A]/30'
                  }
                `}
                data-testid={`role-${role.id}`}
              >
                <div className="flex items-start gap-4">
                  <div className={`p-2 bg-[#18181B] border border-[#27272A]`}>
                    <Icon className={`w-6 h-6 ${role.color}`} />
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-mono text-sm font-bold text-white uppercase tracking-wide">
                        {role.label}
                      </h3>
                      {isSelected && (
                        <Check className="w-5 h-5 text-[#FFD60A]" />
                      )}
                    </div>
                    
                    <p className="font-mono text-xs text-[#A1A1AA] leading-relaxed mb-2">
                      {role.description}
                    </p>
                    
                    <div className="flex items-start gap-2 mt-2 pt-2 border-t border-[#27272A]">
                      <span className="font-mono text-[10px] text-[#52525B] uppercase tracking-wider">Focus:</span>
                      <p className="font-mono text-[10px] text-white">{role.focus}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2 mt-6 pt-4 border-t border-[#27272A]">
          <Button
            onClick={handleSelect}
            className="flex-1 bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider"
            data-testid="confirm-role-btn"
          >
            <Check className="w-4 h-4 mr-2" />
            CONFIRM ROLE
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RoleSelector;
export { USER_ROLES };