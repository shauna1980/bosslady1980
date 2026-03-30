import React, { useState } from 'react';
import { MapPin, AlertTriangle, Zap, Droplet, Flame, Wifi, Navigation } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const UTILITY_TYPES = {
  water: { 
    label: 'Water', 
    icon: Droplet, 
    color: 'text-blue-400',
    lineColor: '#3B82F6',
    depth: '3-6 feet',
    callBeforeDig: true
  },
  sewer: { 
    label: 'Sewer', 
    icon: Droplet, 
    color: 'text-green-600',
    lineColor: '#059669',
    depth: '4-6 feet',
    callBeforeDig: true
  },
  gas: { 
    label: 'Natural Gas', 
    icon: Flame, 
    color: 'text-orange-400',
    lineColor: '#F97316',
    depth: '18-24 inches',
    callBeforeDig: true,
    danger: 'HIGH RISK - Call 811 before ANY digging'
  },
  electric: { 
    label: 'Electric', 
    icon: Zap, 
    color: 'text-yellow-400',
    lineColor: '#FFD60A',
    depth: '18-36 inches',
    callBeforeDig: true,
    danger: 'ELECTROCUTION RISK - Call 811'
  },
  cable: { 
    label: 'Cable/Fiber', 
    icon: Wifi, 
    color: 'text-purple-400',
    lineColor: '#A855F7',
    depth: '6-18 inches',
    callBeforeDig: true
  },
  storm_drain: { 
    label: 'Storm Drain', 
    icon: Droplet, 
    color: 'text-cyan-400',
    lineColor: '#06B6D4',
    depth: '2-4 feet',
    callBeforeDig: false
  }
};

const UtilityMapper = ({ propertyAddress, onClose }) => {
  const [address, setAddress] = useState(propertyAddress || '');
  const [loading, setLoading] = useState(false);
  const [utilityData, setUtilityData] = useState(null);
  const [show811Info, setShow811Info] = useState(false);

  const handleLookup = async () => {
    if (!address) {
      toast.error('Please enter a property address');
      return;
    }

    setLoading(true);
    toast.info('Querying municipal utility databases...');

    try {
      const response = await axios.post(`${API}/lookup-utilities`, {
        address: address
      });

      setUtilityData(response.data);
      
      if (response.data.utilities_found > 0) {
        toast.success(`Found ${response.data.utilities_found} utility lines on record`);
      } else {
        toast.warning('No utility records found - call 811 for accurate marking');
      }
    } catch (error) {
      console.error('Utility lookup error:', error);
      toast.error('Failed to retrieve utility data');
    } finally {
      setLoading(false);
    }
  };

  const call811Message = () => {
    setShow811Info(true);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="bg-[#18181B] border border-[#27272A] text-white max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-mono text-[#FFD60A] tracking-wider text-lg flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            UTILITY LINE MAPPING
          </DialogTitle>
        </DialogHeader>

        {/* 811 Warning Banner */}
        <div className="bg-[#EF4444]/20 border-2 border-[#EF4444] p-4 mt-2">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-[#EF4444] flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-mono text-sm font-bold text-[#EF4444] uppercase mb-2">
                CALL 811 BEFORE YOU DIG - IT'S THE LAW!
              </h3>
              <p className="font-mono text-xs text-white leading-relaxed mb-2">
                This map shows APPROXIMATE utility locations from government records. For EXACT locations and FREE professional marking service:
              </p>
              <Button
                onClick={call811Message}
                className="bg-[#EF4444] hover:bg-[#DC2626] text-white font-mono text-xs mt-2"
                data-testid="call-811-btn"
              >
                📞 CALL 811 (FREE SERVICE) - 2-3 DAYS BEFORE DIGGING
              </Button>
            </div>
          </div>
        </div>

        {/* Address Input */}
        <div className="mt-4 space-y-2">
          <Label className="font-mono text-xs text-[#A1A1AA] uppercase tracking-wider">
            Property Address
          </Label>
          <div className="flex gap-2">
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="123 Main St, City, State ZIP"
              className="flex-1 bg-[#27272A] border-[#27272A] text-white font-mono"
              data-testid="address-input"
            />
            <Button
              onClick={handleLookup}
              disabled={loading}
              className="bg-[#3B82F6] hover:bg-[#2563EB] text-white font-mono text-xs px-6"
              data-testid="lookup-btn"
            >
              {loading ? 'SEARCHING...' : 'LOOKUP UTILITIES'}
            </Button>
          </div>
          <p className="text-[10px] font-mono text-[#52525B]">
            Data sources: Municipal GIS, County Records, Utility Company Maps
          </p>
        </div>

        {/* Utility Data Display */}
        {utilityData && (
          <div className="mt-6 space-y-4">
            {/* Data Source Info */}
            <div className="bg-[#27272A] border border-[#3F3F46] p-3">
              <p className="font-mono text-xs text-[#A1A1AA]">
                <span className="text-[#FFD60A]">Data Source:</span> {utilityData.data_source}
              </p>
              <p className="font-mono text-xs text-[#A1A1AA] mt-1">
                <span className="text-[#FFD60A]">Last Updated:</span> {utilityData.last_updated}
              </p>
              <p className="font-mono text-xs text-[#A1A1AA] mt-1">
                <span className="text-[#FFD60A]">Parcel ID:</span> {utilityData.parcel_id}
              </p>
            </div>

            {/* Utility Lines Found */}
            <div className="grid grid-cols-2 gap-3">
              {utilityData.utilities && utilityData.utilities.map((utility, idx) => {
                const config = UTILITY_TYPES[utility.type] || {};
                const Icon = config.icon || MapPin;
                
                return (
                  <div 
                    key={idx}
                    className="bg-[#27272A] border border-[#3F3F46] p-4 hover:border-[#FFD60A] transition-colors"
                    data-testid={`utility-${utility.type}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 bg-[#18181B] border border-[#3F3F46]`}>
                        <Icon className={`w-5 h-5 ${config.color}`} />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-mono text-sm font-bold text-white uppercase">
                          {config.label}
                        </h4>
                        <div className="space-y-1 mt-2 text-xs font-mono">
                          <p className="text-[#A1A1AA]">
                            Location: <span className="text-white">{utility.location}</span>
                          </p>
                          <p className="text-[#A1A1AA]">
                            Depth: <span className="text-[#FFD60A]">{config.depth}</span>
                          </p>
                          <p className="text-[#A1A1AA]">
                            Distance: <span className="text-white">{utility.distance_from_property}</span>
                          </p>
                          {utility.easement && (
                            <p className="text-[#A1A1AA]">
                              Easement: <span className="text-[#3B82F6]">{utility.easement}</span>
                            </p>
                          )}
                        </div>
                        
                        {config.danger && (
                          <div className="mt-2 bg-[#EF4444]/20 border border-[#EF4444] p-2">
                            <p className="text-[10px] font-mono text-[#EF4444] font-bold">
                              ⚠️ {config.danger}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Visual Map Overlay */}
            {utilityData.map_image && (
              <div className="bg-[#27272A] border border-[#3F3F46] p-4">
                <h4 className="font-mono text-xs text-[#52525B] uppercase tracking-wider mb-3">
                  Utility Overlay Map
                </h4>
                <div className="relative">
                  <img 
                    src={utilityData.map_image} 
                    alt="Utility map" 
                    className="w-full h-auto border border-[#3F3F46]"
                  />
                  {/* Legend */}
                  <div className="absolute bottom-2 left-2 bg-[#18181B]/95 border border-[#27272A] p-2 space-y-1">
                    {Object.entries(UTILITY_TYPES).map(([key, config]) => (
                      <div key={key} className="flex items-center gap-2">
                        <div 
                          className="w-4 h-0.5" 
                          style={{ backgroundColor: config.lineColor }}
                        />
                        <span className="font-mono text-[9px] text-white">{config.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Safety Warnings for Project */}
            {utilityData.project_warnings && utilityData.project_warnings.length > 0 && (
              <div className="bg-[#EF4444]/20 border-2 border-[#EF4444] p-4">
                <h4 className="font-mono text-sm font-bold text-[#EF4444] uppercase mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  PROJECT-SPECIFIC WARNINGS
                </h4>
                <ul className="space-y-2">
                  {utilityData.project_warnings.map((warning, idx) => (
                    <li key={idx} className="font-mono text-xs text-white flex items-start gap-2">
                      <span className="text-[#EF4444]">⚠</span>
                      <span>{warning}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 811 Instructions */}
            <div className="bg-[#3B82F6]/20 border border-[#3B82F6] p-4">
              <h4 className="font-mono text-sm font-bold text-[#3B82F6] uppercase mb-2">
                NEXT STEPS - REQUIRED BY LAW
              </h4>
              <ol className="space-y-2 font-mono text-xs text-white">
                <li className="flex gap-2">
                  <span className="text-[#FFD60A] font-bold">1.</span>
                  <span>Call 811 or visit <span className="text-[#FFD60A]">call811.com</span> at least 2-3 business days before digging</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[#FFD60A] font-bold">2.</span>
                  <span>Provide your address and describe planned work (e.g., "digging 6ft trench for addition")</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[#FFD60A] font-bold">3.</span>
                  <span>Wait for utility companies to mark lines with spray paint/flags (FREE service)</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[#FFD60A] font-bold">4.</span>
                  <span>Dig carefully with hand tools within 18-24 inches of marked utilities</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[#FFD60A] font-bold">5.</span>
                  <span className="text-[#EF4444] font-bold">If you damage a utility line without calling 811, YOU are liable for repair costs + fines up to $50,000</span>
                </li>
              </ol>
            </div>
          </div>
        )}

        {/* 811 Information Modal */}
        {show811Info && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="bg-[#18181B] border-2 border-[#FFD60A] p-6 max-w-md">
              <h3 className="font-mono text-lg font-bold text-[#FFD60A] mb-4">
                CALL 811 BEFORE YOU DIG
              </h3>
              <div className="space-y-3 font-mono text-sm text-white">
                <p><span className="text-[#FFD60A]">Phone:</span> 811 (USA)</p>
                <p><span className="text-[#FFD60A]">Website:</span> call811.com</p>
                <p><span className="text-[#FFD60A]">Service:</span> FREE</p>
                <p><span className="text-[#FFD60A]">When:</span> 2-3 business days before digging</p>
                <p className="text-[#EF4444] font-bold mt-4">
                  Digging without calling 811 is ILLEGAL in all 50 states!
                </p>
              </div>
              <Button
                onClick={() => setShow811Info(false)}
                className="w-full mt-4 bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs"
              >
                I UNDERSTAND
              </Button>
            </div>
          </div>
        )}

        <div className="flex gap-2 mt-6 pt-4 border-t border-[#27272A]">
          <Button
            onClick={onClose}
            className="flex-1 bg-[#27272A] hover:bg-[#3F3F46] text-white font-mono text-xs"
          >
            CLOSE
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UtilityMapper;
