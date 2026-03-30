import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ARViewer = ({ videoId, analysisData }) => {
  const [qrCode, setQrCode] = useState(null);
  const [arUrl, setArUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);

  useEffect(() => {
    generateARMarker();
  }, [videoId]);

  const generateARMarker = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/generate-ar-marker/${videoId}`);
      setQrCode(response.data.qr_code);
      setArUrl(response.data.ar_url);
    } catch (error) {
      console.error('AR marker generation error:', error);
      toast.error('Failed to generate AR marker');
    } finally {
      setLoading(false);
    }
  };

  const downloadQRCode = () => {
    if (!qrCode) return;
    
    const link = document.createElement('a');
    link.href = qrCode;
    link.download = `ar-marker-${videoId}.png`;
    link.click();
    toast.success('QR code downloaded');
  };

  if (!analysisData) return null;

  return (
    <div className="bg-[#18181B] border border-[#27272A] p-4" data-testid="ar-viewer">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-[#FFD60A]" />
          <h3 className="font-mono text-xs text-[#A1A1AA] uppercase tracking-widest">AR Visualization</h3>
        </div>
        <Button
          size="sm"
          onClick={() => setShowOverlay(!showOverlay)}
          className="h-6 px-2 bg-[#27272A] hover:bg-[#3F3F46] text-white font-mono text-[10px]"
        >
          {showOverlay ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
        </Button>
      </div>

      {showOverlay && (
        <>
          <div className="bg-[#27272A] p-4 flex flex-col items-center justify-center">
            {loading ? (
              <div className="h-48 flex items-center justify-center">
                <p className="font-mono text-xs text-[#A1A1AA]">Generating QR code...</p>
              </div>
            ) : qrCode ? (
              <div className="bg-white p-4">
                <img src={qrCode} alt="AR QR Code" className="w-40 h-40" />
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center">
                <p className="font-mono text-xs text-[#52525B]">No QR code available</p>
              </div>
            )}
          </div>

          <p className="text-[10px] font-mono text-[#A1A1AA] mt-3 text-center leading-relaxed">
            Scan this QR code with your mobile device to view AR overlay with labeled components
          </p>

          <div className="flex gap-2 mt-3">
            <Button
              onClick={downloadQRCode}
              disabled={!qrCode}
              size="sm"
              className="flex-1 bg-[#3B82F6] hover:bg-[#2563EB] text-white font-mono text-xs tracking-wider"
              data-testid="download-qr-btn"
            >
              <Download className="w-4 h-4 mr-2" />
              DOWNLOAD QR
            </Button>
            {arUrl && (
              <Button
                onClick={() => window.open(arUrl, '_blank')}
                size="sm"
                className="flex-1 bg-[#FFD60A] hover:bg-[#E6C109] text-black font-mono text-xs tracking-wider"
                data-testid="open-ar-btn"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                OPEN AR
              </Button>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#27272A]">
            <p className="font-mono text-[10px] text-[#52525B] uppercase tracking-wider mb-2">AR Features</p>
            <ul className="space-y-1 text-[10px] font-mono text-[#A1A1AA]">
              <li>• Transparent component labels</li>
              <li>• Hover for detailed measurements</li>
              <li>• Material identification tags</li>
              <li>• Real-world scale positioning</li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
};

export default ARViewer;
