
import React, { useState, useRef } from 'react';
import { Camera, Upload, RefreshCw, Download, Car, Sparkles, CheckCircle2, ChevronRight, Settings2, Image as ImageIcon, Plus } from 'lucide-react';
import { analyzeCarImage } from './services/geminiService';
import { BannerConfig, AnalysisResult } from './types';
import { MASTER_FEATURES } from './constants';
import BannerCanvas, { BannerCanvasHandle } from './components/BannerCanvas';

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [brandingOverlay, setBrandingOverlay] = useState<string | null>(null);
  const [lCertBadge, setLCertBadge] = useState<string | null>(null);
  
  const [carModel, setCarModel] = useState('2024 Lexus RX 350');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [config, setConfig] = useState<BannerConfig | null>(null);
  const [customFeature, setCustomFeature] = useState('');
  
  const canvasRef = useRef<BannerCanvasHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const brandingInputRef = useRef<HTMLInputElement>(null);
  const lCertInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setter(event.target?.result as string);
        if (setter === setImage) {
          setAnalysisResult(null);
          setConfig(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const runAnalysis = async () => {
    if (!image) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeCarImage(image, carModel);
      setAnalysisResult(result);
      
      setConfig({
        features: result.detectedFeatures.slice(0, 3),
        carModel,
        isLCertified: result.isLCertified,
        warrantyYear: '2030',
        wheelSize: '20',
        brandingOverlay: brandingOverlay || undefined,
        lCertBadge: lCertBadge || undefined
      });
    } catch (error) {
      console.error(error);
      alert("Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Sync assets to config if they change after initial analysis
  React.useEffect(() => {
    if (config) {
      setConfig(prev => prev ? ({
        ...prev,
        brandingOverlay: brandingOverlay || undefined,
        lCertBadge: lCertBadge || undefined
      }) : null);
    }
  }, [brandingOverlay, lCertBadge]);

  const toggleFeature = (featureLabel: string) => {
    if (!config) return;
    const isSelected = config.features.includes(featureLabel);
    
    let newFeatures;
    if (isSelected) {
      newFeatures = config.features.filter(f => f !== featureLabel);
    } else {
      newFeatures = [...config.features, featureLabel].slice(-3);
    }
    
    setConfig({ ...config, features: newFeatures });
  };

  const addCustomFeature = () => {
    if (!config || !customFeature.trim()) return;
    const label = customFeature.trim();
    if (!config.features.includes(label)) {
      setConfig({
        ...config,
        features: [...config.features, label].slice(-3)
      });
    }
    setCustomFeature('');
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col text-neutral-900">
      {/* Premium Header */}
      <header className="bg-black text-white h-24 px-8 flex items-center justify-between sticky top-0 z-50 shadow-2xl">
        <div className="flex items-center gap-5">
          <div className="bg-red-600 w-14 h-14 rounded-full shadow-lg shadow-red-900/40 flex items-center justify-center">
            {/* Reverted to old logo: Car icon */}
            <Car size={32} className="text-white" />
          </div>
          <div>
            <h1 className="font-black text-2xl tracking-tighter leading-none text-white uppercase">JOHNSON LEXUS OF DURHAM</h1>
            <p className="text-[11px] text-neutral-400 font-bold tracking-[0.1em] uppercase mt-1.5">Automated Pre-Owned Listing</p>
          </div>
        </div>
        <div className="hidden lg:flex items-center gap-8 text-xs font-bold uppercase tracking-widest text-neutral-400">
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Input Controls */}
        <div className="lg:col-span-5 space-y-8">
          <section className="bg-white rounded-3xl shadow-xl shadow-neutral-200/50 border border-neutral-100 p-8">
            <h2 className="text-xl font-black mb-6 flex items-center gap-3">
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-red-100 text-red-600 text-sm">1</span>
              Configure Listing
            </h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-black text-neutral-400 uppercase tracking-widest mb-3">Vehicle Details</label>
                <input 
                  type="text" 
                  value={carModel}
                  onChange={(e) => setCarModel(e.target.value)}
                  placeholder="e.g. 2024 Lexus GX 550"
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-5 py-4 font-bold focus:ring-4 focus:ring-red-500/10 focus:border-red-500 outline-none transition-all placeholder:text-neutral-300"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-neutral-400 uppercase tracking-widest mb-3">Vehicle Photography</label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative group border-2 border-dashed rounded-2xl p-6 transition-all cursor-pointer flex flex-col items-center justify-center gap-3 ${
                    image ? 'border-green-500 bg-green-50/50' : 'border-neutral-200 hover:border-red-400 hover:bg-red-50/50'
                  }`}
                >
                  {image ? (
                    <div className="text-center">
                      <CheckCircle2 size={24} className="text-green-600 mx-auto mb-2" />
                      <p className="text-xs font-bold text-green-800">Car Photo Ready</p>
                    </div>
                  ) : (
                    <>
                      <Upload size={24} className="text-neutral-400 group-hover:text-red-500" />
                      <p className="text-xs font-black text-neutral-700">Upload Car Photo</p>
                    </>
                  )}
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, setImage)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Branding Footer</label>
                  <button 
                    onClick={() => brandingInputRef.current?.click()}
                    className={`w-full py-3 border-2 border-dashed rounded-xl flex flex-col items-center gap-1 transition-all ${brandingOverlay ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-neutral-200 text-neutral-400 hover:border-blue-200 hover:bg-blue-50/30'}`}
                  >
                    <ImageIcon size={18} />
                    <span className="text-[10px] font-black uppercase">{brandingOverlay ? 'Replace' : 'Upload'}</span>
                  </button>
                  <input type="file" ref={brandingInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, setBrandingOverlay)} />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">L-Cert Badge</label>
                  <button 
                    onClick={() => lCertInputRef.current?.click()}
                    className={`w-full py-3 border-2 border-dashed rounded-xl flex flex-col items-center gap-1 transition-all ${lCertBadge ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-neutral-200 text-neutral-400 hover:border-amber-200 hover:bg-amber-50/30'}`}
                  >
                    <ImageIcon size={18} />
                    <span className="text-[10px] font-black uppercase">{lCertBadge ? 'Replace' : 'Upload'}</span>
                  </button>
                  <input type="file" ref={lCertInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, setLCertBadge)} />
                </div>
              </div>

              <button
                onClick={runAnalysis}
                disabled={!image || isAnalyzing}
                className={`w-full py-5 rounded-2xl font-black text-lg flex items-center justify-center gap-3 transition-all shadow-xl ${
                  !image || isAnalyzing 
                  ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed' 
                  : 'bg-red-600 text-white hover:bg-red-700 hover:shadow-red-600/30 active:scale-[0.98]'
                }`}
              >
                {isAnalyzing ? (
                  <><RefreshCw size={24} className="animate-spin" /> GENERATING...</>
                ) : (
                  <><Sparkles size={24} /> GENERATE LISTING</>
                )}
              </button>
            </div>
          </section>

          {config && (
            <section className="bg-white rounded-3xl shadow-xl shadow-neutral-200/50 border border-neutral-100 p-8 animate-in slide-in-from-bottom-6 duration-700">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-black flex items-center gap-3 text-neutral-900">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-red-100 text-red-600 text-sm">2</span>
                  Refine Features
                </h2>
                <div className="px-3 py-1 bg-neutral-100 rounded-full text-[10px] font-black text-neutral-500 uppercase">
                  {config.features.length}/3 SELECTED
                </div>
              </div>

              {/* Custom Feature Input */}
              <div className="mb-6 group">
                <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Add Custom Feature</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={customFeature}
                    onChange={(e) => setCustomFeature(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addCustomFeature()}
                    placeholder="Type custom feature..."
                    className="flex-1 text-sm font-bold border border-neutral-200 bg-neutral-50 rounded-xl px-4 py-3 focus:bg-white focus:ring-4 focus:ring-red-500/10 focus:border-red-500 outline-none transition-all"
                  />
                  <button 
                    onClick={addCustomFeature}
                    className="aspect-square bg-red-600 text-white rounded-xl flex items-center justify-center hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
                  >
                    <Plus size={20} />
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-3 max-h-[280px] overflow-y-auto pr-3 custom-scrollbar">
                {MASTER_FEATURES.map((feature) => {
                  const isActive = config.features.includes(feature.label);
                  return (
                    <button
                      key={feature.id}
                      onClick={() => toggleFeature(feature.label)}
                      className={`group flex items-center justify-between px-5 py-4 rounded-xl text-sm font-bold border transition-all ${
                        isActive
                          ? 'bg-red-600 border-red-600 text-white shadow-lg shadow-red-600/20'
                          : 'bg-neutral-50 border-neutral-100 text-neutral-600 hover:border-red-200 hover:bg-white'
                      }`}
                    >
                      <span className="truncate">{feature.label.replace('__', '...')}</span>
                      {isActive ? <CheckCircle2 size={18} /> : <ChevronRight size={18} className="text-neutral-300 group-hover:text-red-300" />}
                    </button>
                  );
                })}
              </div>

              <div className="mt-10 space-y-6 pt-8 border-t border-neutral-100">
                 <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                        <CheckCircle2 size={20} className={config.isLCertified ? 'text-red-600' : 'text-neutral-300'} />
                      </div>
                      <span className="text-sm font-black text-neutral-700">L/Certified Program</span>
                    </div>
                    <button 
                      onClick={() => setConfig({...config, isLCertified: !config.isLCertified})}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none ${config.isLCertified ? 'bg-red-600' : 'bg-neutral-300'}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-300 ${config.isLCertified ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                 </div>

                 {config.features.some(f => f.includes('warranty') || f.includes('Wheels')) && (
                   <div className="grid grid-cols-2 gap-4">
                     {config.features.some(f => f.includes('warranty')) && (
                       <div className="space-y-2">
                         <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Warranty Year</label>
                         <input 
                           type="text" 
                           value={config.warrantyYear}
                           onChange={(e) => setConfig({...config, warrantyYear: e.target.value})}
                           className="w-full text-sm font-bold border border-neutral-200 bg-neutral-50 rounded-xl px-4 py-3"
                         />
                       </div>
                     )}
                     {config.features.some(f => f.includes('Wheels')) && (
                       <div className="space-y-2">
                         <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Wheel Size</label>
                         <input 
                           type="text" 
                           value={config.wheelSize}
                           onChange={(e) => setConfig({...config, wheelSize: e.target.value})}
                           className="w-full text-sm font-bold border border-neutral-200 bg-neutral-50 rounded-xl px-4 py-3"
                         />
                       </div>
                     )}
                   </div>
                 )}
              </div>
            </section>
          )}
        </div>

        {/* Output Preview */}
        <div className="lg:col-span-7">
          {config && image ? (
            <div className="sticky top-28 space-y-8 animate-in fade-in duration-1000">
              <div className="flex items-end justify-between">
                <div>
                  <h2 className="text-3xl font-black text-neutral-900 tracking-tighter">Final Asset</h2>
                  <p className="text-neutral-400 text-sm font-medium mt-1">Branded with your uploaded marketing components.</p>
                </div>
                <div className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-xl text-xs font-black">
                   <Settings2 size={14} /> READY FOR LISTING
                </div>
              </div>

              <BannerCanvas 
                ref={canvasRef}
                imageSrc={image}
                config={config}
              />

              <div className="bg-neutral-900 p-8 rounded-[2rem] shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Sparkles size={120} className="text-white" />
                </div>
                <div className="relative z-10 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center">
                      <Sparkles size={16} className="text-white" />
                    </div>
                    <h4 className="font-black text-white uppercase tracking-widest text-sm">AI Optimization</h4>
                  </div>
                  <p className="text-neutral-400 text-sm leading-relaxed font-medium">
                    {analysisResult?.reasoning || "Optimized features selected based on vehicle recognition and dealership preferences."}
                  </p>
                  <button
                    onClick={() => canvasRef.current?.download()}
                    className="w-full py-5 bg-white text-black rounded-2xl font-black text-xl flex items-center justify-center gap-3 hover:bg-neutral-100 transition-all shadow-xl active:scale-[0.98]"
                  >
                    <Download size={24} />
                    EXPORT FINAL IMAGE
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[600px] flex flex-col items-center justify-center border-4 border-dashed border-neutral-200 rounded-[3rem] bg-neutral-50/50 p-12 text-center text-neutral-300 transition-all hover:bg-white hover:border-red-100">
              <div className="w-32 h-32 bg-neutral-100 rounded-full flex items-center justify-center mb-8 shadow-inner">
                <ImageIcon size={64} />
              </div>
              <h3 className="text-2xl font-black text-neutral-500 mb-3 text-neutral-900">No Image Generated</h3>
              <p className="max-w-xs text-sm font-medium text-neutral-400">
                Upload your car photo and branding assets to build the listing.
              </p>
            </div>
          )}
        </div>
      </main>

      <footer className="py-10 px-8 flex flex-col items-center gap-4 text-neutral-400 text-xs font-bold uppercase tracking-[0.3em] border-t border-neutral-200">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
          SYSTEM OPERATIONAL
        </div>
        <div className="text-neutral-900 font-black tracking-widest">&copy; {new Date().getFullYear()} JOHNSON LEXUS OF DURHAM</div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f5f5f5;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e5e5e5;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #d4d4d4;
        }
      `}</style>
    </div>
  );
}
