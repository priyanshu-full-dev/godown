'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  PlusCircle, 
  Calendar, 
  Building, 
  ClipboardList,
  Camera,
  X,
  Check,
  Plus,
  Trash2,
  Inbox,
  Eye,
  AlertTriangle,
  RefreshCw,
  Upload
} from 'lucide-react';
import { Product, DamagedItem } from '../../lib/data';

interface DamagedProductsViewProps {
  products: Product[];
  damagedItems: DamagedItem[];
  onLogDamage: (
    productId: string,
    quantity: number,
    reason: string,
    date: string,
    photoUrl?: string
  ) => DamagedItem;
  userRole?: 'superadmin' | 'branchadmin';
}

export default function DamagedProductsView({ 
  products, 
  damagedItems, 
  onLogDamage,
  userRole
}: DamagedProductsViewProps) {
  // Modal States
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string | null>(null);

  // Form State
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState<number | ''>('');
  const [reason, setReason] = useState('Scratched surface / dented edge');
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [capturedPhoto, setCapturedPhoto] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState(false);

  // Camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Search Filter State
  const [searchTerm, setSearchTerm] = useState('');

  // Filtered damaged list
  const filteredItems = damagedItems.filter(item => 
    item.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.productCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.reason.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error('Webcam stream failed', err);
      setCameraError('Could not access camera. Please upload a photo instead.');
      setIsCameraActive(false);
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Capture Snapshot
  const captureSnapshot = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setCapturedPhoto(dataUrl);
        stopCamera();
      }
    }
  };

  // Handle local file upload fallback
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Cleanup camera stream on close
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) {
      alert('Please select a product.');
      return;
    }
    if (!quantity || Number(quantity) <= 0) {
      alert('Please enter a valid damaged quantity.');
      return;
    }

    // Call page handler
    onLogDamage(
      productId,
      Number(quantity),
      reason,
      logDate,
      capturedPhoto || undefined
    );

    // Reset Form
    setProductId(products[0]?.id || '');
    setQuantity('');
    setReason('Scratched surface / dented edge');
    setCapturedPhoto('');
    setSuccessMessage(true);

    setTimeout(() => {
      setSuccessMessage(false);
      setIsLogModalOpen(false);
    }, 1500);
  };

  return (
    <div className="flex flex-col gap-6 animate-[fadeIn_0.4s_ease-out]">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center p-5 mb-4 glass-panel">
        <div className="flex gap-4 flex-wrap items-center flex-1">
          {/* Header title */}
          <div className="text-lg font-semibold text-text-primary flex items-center gap-2 mr-4">
            <AlertTriangle size={20} className="text-gradient-rose-orange bg-gradient-to-r from-accent-rose to-accent-amber bg-clip-text text-transparent" />
            <span>Damaged Inventory Registry</span>
          </div>

          {/* Search box */}
          <div className="flex items-center bg-black/5 dark:bg-black/25 border border-glass-border rounded-lg px-4 py-2 gap-2 text-xs w-[260px]">
            <Building size={14} className="text-text-muted" />
            <input 
              type="text" 
              placeholder="Search by code or product..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border-none bg-transparent text-text-primary outline-none w-full"
            />
          </div>
        </div>

        {/* Top Button to Log damage - Lock for Super Admin */}
        {userRole === 'branchadmin' && (
          <button
            onClick={() => {
              setProductId(products[0]?.id || '');
              setIsLogModalOpen(true);
            }}
            className="glass-button primary py-2.5 px-5 flex items-center gap-2 bg-gradient-to-r from-accent-rose to-accent-purple! animate-[fadeIn_0.2s_ease-out]"
          >
            <Camera size={18} />
            <span>Report Damaged Stock</span>
          </button>
        )}
      </div>

      {/* Damaged List Table */}
      <div className="glass-panel p-2">
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Date Reported</th>
                {userRole === 'superadmin' && (
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Branch</th>
                )}
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Product Name</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Item Code</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Damaged Quantity</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Reason / Notes</th>
                <th style={{ textAlign: 'center' }} className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Photo Proof</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={userRole === 'superadmin' ? 7 : 6}>
                    <div className="p-16 text-center text-text-muted flex flex-col items-center gap-4">
                      <Inbox size={48} className="text-text-muted" />
                      <span>No damaged stock logged.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-white/1.5 cursor-pointer">
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">{item.date}</td>
                    {userRole === 'superadmin' && (
                      <td className="p-4 text-sm border-b border-white/3 text-text-primary align-middle font-bold">
                        <span className="bg-white/5 border border-glass-border px-2.5 py-1 rounded text-xs text-accent-cyan">{item.branch}</span>
                      </td>
                    )}
                    <td className="p-4 text-sm border-b border-white/3 text-text-primary font-semibold align-middle">{item.productName}</td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-muted font-mono align-middle">{item.productCode}</td>
                    <td className="p-4 text-sm border-b border-white/3 text-accent-rose font-bold align-middle">
                      -{item.quantity} units
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle truncate max-w-[220px]" title={item.reason}>
                      {item.reason}
                    </td>
                    <td style={{ textAlign: 'center' }} className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">
                      {item.photoUrl ? (
                        <button 
                          onClick={() => setSelectedPhotoUrl(item.photoUrl || null)}
                          className="w-10 h-10 rounded border border-glass-border overflow-hidden inline-block hover:border-accent-cyan active:scale-95 transition-all"
                        >
                          <img src={item.photoUrl} alt="proof" className="w-full h-full object-cover" />
                        </button>
                      ) : (
                        <span className="text-xs text-text-muted font-sans font-medium">No Photo</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Log Damaged Product Form Overlay */}
      {isLogModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[580px] bg-bg-secondary text-text-primary rounded-xl border border-glass-border shadow-2xl overflow-hidden animate-[scaleUp_0.25s_ease-out]">
            <div className="bg-bg-tertiary px-6 py-4 border-b border-glass-border flex justify-between items-center">
              <div className="flex items-center gap-2">
                <AlertTriangle size={20} className="text-accent-rose" />
                <span className="text-base font-bold text-text-primary">Log Damaged Inventory Item</span>
              </div>
              <button 
                onClick={() => {
                  stopCamera();
                  setIsLogModalOpen(false);
                }} 
                className="text-text-muted hover:text-text-primary p-1"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              {successMessage && (
                <div className="flex items-center gap-2 bg-accent-emerald/15 border border-accent-emerald/20 text-accent-emerald px-4 py-3 rounded-lg text-sm">
                  <Check size={16} />
                  <span>Stock damage logged. Inventory levels decremented.</span>
                </div>
              )}

              {/* Select Product */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-secondary">Damaged Product</span>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="glass-input w-full cursor-pointer bg-bg-secondary"
                  required
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id} className="bg-bg-secondary text-text-primary">
                      {p.name} {p.thickness !== 'N/A' ? `(${p.thickness})` : p.size !== 'Standard' ? `(${p.size})` : ''} [Stock: {p.stock}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Quantity */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-secondary">Quantity Damaged</span>
                  <input
                    type="number"
                    min="1"
                    placeholder="Pieces / Sheets"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value ? Number(e.target.value) : '')}
                    className="glass-input w-full"
                    required
                  />
                </div>

                {/* Date */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-secondary">Date Found</span>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="glass-input w-full"
                    required
                  />
                </div>
              </div>

              {/* Reason */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-secondary">Damage Reason / Notes</span>
                <input
                  type="text"
                  placeholder="e.g. Broken edges, water stain, surface scratches"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="glass-input w-full"
                  required
                />
              </div>

              {/* CAMERA INTERFACE AND SNAPSHOT VIEW */}
              <div className="flex flex-col gap-2.5 mt-2 border-t border-glass-border pt-4">
                <span className="text-xs font-semibold text-text-secondary uppercase">Photo Proof of Damage</span>
                
                {/* Camera View Area */}
                {isCameraActive ? (
                  <div className="relative rounded-lg overflow-hidden border border-glass-border aspect-video bg-black flex flex-col justify-center items-center">
                    <video ref={videoRef} className="w-full h-full object-cover" playsInline muted></video>
                    <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
                      <button 
                        type="button" 
                        onClick={captureSnapshot} 
                        className="bg-accent-rose text-white py-1.5 px-4 rounded-md font-semibold text-xs transition-all hover:bg-accent-rose-hover cursor-pointer"
                      >
                        Capture Photo
                      </button>
                      <button 
                        type="button" 
                        onClick={stopCamera} 
                        className="bg-slate-800 text-white py-1.5 px-4 rounded-md font-semibold text-xs transition-all hover:bg-slate-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : capturedPhoto ? (
                  /* Captured Photo Preview */
                  <div className="relative rounded-lg overflow-hidden border border-glass-border aspect-video bg-black">
                    <img src={capturedPhoto} alt="captured screenshot" className="w-full h-full object-contain" />
                    <button
                      type="button"
                      onClick={() => setCapturedPhoto('')}
                      className="absolute top-2 right-2 bg-black/60 hover:bg-black text-white p-1 rounded-full cursor-pointer"
                      aria-label="Remove photo"
                    >
                      <X size={16} />
                    </button>
                    <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                      <button 
                        type="button" 
                        onClick={startCamera} 
                        className="bg-slate-800 text-white py-1.5 px-4 rounded-md font-semibold text-xs transition-all hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw size={12} />
                        <span>Retake Photo</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Initial State with Options to Trigger Camera or Upload File */
                  <div className="border border-dashed border-glass-border rounded-lg p-5 flex flex-col items-center justify-center gap-3 bg-white/2">
                    <div className="flex gap-4">
                      {/* Webcam capture trigger */}
                      <button
                        type="button"
                        onClick={startCamera}
                        className="glass-button py-2 px-4 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera size={14} className="text-accent-rose" />
                        <span>Snap Live Photo</span>
                      </button>

                      {/* Local file picker fallback */}
                      <label className="glass-button py-2 px-4 text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-text-secondary hover:text-text-primary">
                        <Upload size={14} className="text-accent-cyan" />
                        <span>Upload File</span>
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={handleFileUpload} 
                          className="hidden" 
                        />
                      </label>
                    </div>
                    {cameraError && (
                      <span className="text-[0.7rem] text-accent-amber text-center flex items-center gap-1">
                        <AlertTriangle size={12} />
                        {cameraError}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Submit / Cancel Actions */}
              <div className="flex gap-3 justify-end mt-2 pt-4 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setIsLogModalOpen(false);
                  }}
                  className="glass-button text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button type="submit" className="glass-button primary text-xs py-2 px-4 bg-gradient-to-r from-accent-rose to-accent-purple!">
                  Log Damage
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Photo Proof Viewer Overlay */}
      {selectedPhotoUrl && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[1100] flex items-center justify-center p-4">
          <div className="relative max-w-full max-h-full">
            <button 
              onClick={() => setSelectedPhotoUrl(null)} 
              className="absolute top-[-40px] right-0 text-white hover:text-slate-300 p-2 flex items-center gap-1 text-xs cursor-pointer font-sans"
            >
              <X size={16} />
              <span>Close</span>
            </button>
            <img src={selectedPhotoUrl} alt="damage proof detailed" className="max-w-[90vw] max-h-[80vh] rounded-lg border border-white/20 shadow-2xl object-contain" />
          </div>
        </div>
      )}

    </div>
  );
}
