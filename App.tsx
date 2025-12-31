
import React, { useState, useRef, useEffect } from 'react';
import { Camera, RefreshCw, Download, Car, Sparkles, CheckCircle2, Settings2, Image as ImageIcon, Plus, FileText, ShieldCheck, Images, X, Edit3, Check } from 'lucide-react';
import { analyzeSpecificCarPhoto } from './services/geminiService';
import { BannerConfig, ImageAnalysisSet } from './types';
import { MASTER_FEATURES } from './constants';
import BannerCanvas, { BannerCanvasHandle } from './components/BannerCanvas';

interface ImageFileRef {
  id: string;
  url: string;
  file: File;
}

export default function App() {
  const [imageRefs, setImageRefs] = useState<ImageFileRef[]>([]);
  const [monroneyFile, setMonroneyFile] = useState<{ data: string; mimeType: string } | null>(null);
  const [brandingOverlay, setBrandingOverlay] = useState<string | null>(null);
  const [lCertifiedLogo, setLCertifiedLogo] = useState<string | null>(null);
  
  const [carModel, setCarModel] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState({ current: 0, total: 0 });
  const [results, setResults] = useState<ImageAnalysisSet[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const [customFeatureInput, setCustomFeatureInput] = useState('');
  const [editingFeatureIndex, setEditingFeatureIndex] = useState<{ setId: string, index: number } | null>(null);
  const [editValue, setEditValue] = useState('');
  
  const carInputRef = useRef<HTMLInputElement>(null);
  const monroneyInputRef = useRef<HTMLInputElement>(null);
  const brandingInputRef = useRef<HTMLInputElement>(null);
  const lCertInputRef = useRef<HTMLInputElement>(null);

  const createdUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
      createdUrlsRef.current.clear();
    };
  }, []);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error("File reading failed"));
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'car' | 'monroney' | 'branding' | 'lcert') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      if (type === 'car') {
        const fileList = Array.from(files);
        const newRefs: ImageFileRef[] = fileList.map((file: File) => {
          const url = URL.createObjectURL(file);
          createdUrlsRef.current.add(url);
          return {
            id: Math.random().toString(36).substring(7),
            url,
            file
          };
        });
        setImageRefs(prev => [...prev, ...newRefs]);
        setResults([]);
      } else if (type === 'monroney') {
        const data = await fileToBase64(files[0]);
        setMonroneyFile({ data, mimeType: files[0].type });
      } else if (type === 'branding') {
        const data = await fileToBase64(files[0]);
        setBrandingOverlay(data);
      } else if (type === 'lcert') {
        const data = await fileToBase64(files[0]);
        setLCertifiedLogo(data);
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("Error reading file. Please try again.");
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const removeImage = (id: string) => {
    setImageRefs(prev => {
      const ref = prev.find(r => r.id === id);
      if (ref) {
        URL.revokeObjectURL(ref.url);
        createdUrlsRef.current.delete(ref.url);
      }
      return prev.filter(r => r.id !== id);
    });
    setResults([]);
  };

  const runAnalysis = async () => {
    if (imageRefs.length === 0 || !brandingOverlay || !lCertifiedLogo || !monroneyFile) {
        alert("Please ensure all requirements (Photos, Sticker, Footer, and Logo) are uploaded first.");
        return;
    }
    
    setIsAnalyzing(true);
    setResults([]); 
    const imagesToProcess = imageRefs.slice(0, 30);
    setAnalysisProgress({ current: 0, total: imagesToProcess.length });
    
    let allUsedFeatures: string[] = [];

    try {
      for (let i = 0; i < imagesToProcess.length; i++) {
        setAnalysisProgress(prev => ({ ...prev, current: i + 1 }));
        
        const currentRef = imagesToProcess[i];
        const base64 = await fileToBase64(currentRef.file);
        
        const analysis = await analyzeSpecificCarPhoto(
          base64, 
          monroneyFile, 
          carModel || "Lexus", 
          allUsedFeatures
        );
        
        allUsedFeatures = [...allUsedFeatures, ...analysis.detectedFeatures];
        
        const config: BannerConfig = {
          id: `banner-${currentRef.id}`,
          imageSrc: currentRef.url,
          features: analysis.detectedFeatures,
          carModel: carModel || "Lexus",
          warrantyYear: '2030',
          wheelSize: '20',
          brandingOverlay: brandingOverlay || '',
          lCertifiedLogo: lCertifiedLogo || '',
          showOverlays: i === 0 
        };

        const newSet: ImageAnalysisSet = {
          id: `set-${currentRef.id}`,
          originalImage: currentRef.url,
          result: analysis,
          config
        };

        setResults(prev => {
          const updated = [...prev, newSet];
          if (updated.length === 1) setSelectedSetId(newSet.id);
          return updated;
        });
      }
    } catch (error: any) {
      console.error("Batch Analysis error:", error);
      alert(`Analysis error: ${error.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleFeatureOnBanner = (setId: string, featureLabel: string) => {
    setResults(prev => prev.map(item => {
      if (item.id !== setId) return item;
      const isSelected = item.config.features.includes(featureLabel);
      const newFeatures = isSelected 
        ? item.config.features.filter(f => f !== featureLabel)
        : [...item.config.features, featureLabel].slice(-2);
      return { ...item, config: { ...item.config, features: newFeatures } };
    }));
  };

  const startEditingFeature = (setId: string, index: number, currentValue: string) => {
    setEditingFeatureIndex({ setId, index });
    setEditValue(currentValue);
  };

  const saveEditedFeature = () => {
    if (!editingFeatureIndex) return;
    setResults(prev => prev.map(item => {
      if (item.id !== editingFeatureIndex.setId) return item;
      const newFeatures = [...item.config.features];
      newFeatures[editingFeatureIndex.index] = editValue;
      return { ...item, config: { ...item.config, features: newFeatures } };
    }));
    setEditingFeatureIndex(null);
  };

  const handleCustomFeatureAdd = () => {
    if (!customFeatureInput || !selectedSetId) return;
    toggleFeatureOnBanner(selectedSetId, customFeatureInput);
    setCustomFeatureInput('');
  };

  const isReadyForAnalysis = imageRefs.length > 0 && monroneyFile && brandingOverlay && lCertifiedLogo;
  const currentSelectedSet = results.find(r => r.id === selectedSetId);

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col text-neutral-900">
      <header className="bg-black text-white h-24 px-8 flex items-center justify-between sticky top-0 z-50 shadow-2xl">
        <div className="flex items-center gap-6">
          <div className="bg-[#E60000] w-14 h-14 rounded-full shadow-lg shadow-red-900/40 flex items-center justify-center">
            <Car size={32} className="text-white" />
          </div>
          <div className="flex flex-col">
            <h1 className="font-black text-2xl tracking-[0.12em] leading-none text-white uppercase">JOHNSON LEXUS OF DURHAM</h1>
            <p className="text-[10px] text-neutral-400 font-black tracking-[0.2em] uppercase mt-2">Automated Pre-Owned Vehicle Listing</p>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-screen-2xl mx-auto w-full p-6 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-4 space-y-8 h-fit lg:sticky lg:top-32">
          <section className="bg-white rounded-[2.5rem] shadow-2xl border border-neutral-100 p-8 space-y-6">
            <h2 className="text-xl font-black flex items-center gap-3">
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-red-100 text-[#E60000] text-sm">1</span>
              Upload Requirements
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Vehicle Name</label>
                <input 
                  type="text" 
                  value={carModel}
                  placeholder="e.g. 2024 Lexus RX 350"
                  onChange={(e) => setCarModel(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-2xl px-5 py-3.5 font-bold outline-none focus:ring-2 focus:ring-red-500/10"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div onClick={() => monroneyInputRef.current?.click()} className={`border-2 border-dashed rounded-2xl p-4 cursor-pointer flex flex-col items-center justify-center gap-1 transition-all ${monroneyFile ? 'border-blue-500 bg-blue-50' : 'border-neutral-200 hover:border-blue-300'} ${isUploading ? 'opacity-50' : ''}`}>
                  <FileText size={20} className={monroneyFile ? "text-blue-600" : "text-neutral-400"} />
                  <p className="text-[9px] font-black uppercase mt-1 text-center">Window Sticker</p>
                  <input type="file" ref={monroneyInputRef} className="hidden" accept="image/*,application/pdf" onChange={(e) => handleFileChange(e, 'monroney')} />
                </div>
                <div onClick={() => lCertInputRef.current?.click()} className={`border-2 border-dashed rounded-2xl p-4 cursor-pointer flex flex-col items-center justify-center gap-1 transition-all ${lCertifiedLogo ? 'border-amber-500 bg-amber-50' : 'border-neutral-200 hover:border-amber-300'} ${isUploading ? 'opacity-50' : ''}`}>
                  <ShieldCheck size={20} className={lCertifiedLogo ? "text-amber-600" : "text-neutral-400"} />
                  <p className="text-[9px] font-black uppercase mt-1 text-center">L/Certified Logo</p>
                  <input type="file" ref={lCertInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'lcert')} />
                </div>
                <div onClick={() => brandingInputRef.current?.click()} className={`border-2 border-dashed rounded-2xl p-4 cursor-pointer flex flex-col items-center justify-center gap-1 transition-all ${brandingOverlay ? 'border-neutral-900 bg-neutral-50' : 'border-neutral-200 hover:border-neutral-400'} ${isUploading ? 'opacity-50' : ''}`}>
                  <ImageIcon size={20} className={brandingOverlay ? "text-neutral-900" : "text-neutral-400"} />
                  <p className="text-[9px] font-black uppercase mt-1 text-center">Lexus Footer</p>
                  <input type="file" ref={brandingInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'branding')} />
                </div>
                <div onClick={() => carInputRef.current?.click()} className={`border-2 border-dashed rounded-2xl p-4 cursor-pointer flex flex-col items-center justify-center gap-1 border-red-200 bg-red-50/30 hover:bg-red-50`}>
                  <Plus size={20} className="text-[#E60000]" />
                  <p className="text-[9px] font-black uppercase mt-1 text-center">Add Photos</p>
                  <input type="file" ref={carInputRef} className="hidden" accept="image/*" multiple onChange={(e) => handleFileChange(e, 'car')} />
                </div>
              </div>

              {imageRefs.length > 0 && (
                <div className="grid grid-cols-5 gap-1.5 max-h-32 overflow-y-auto pr-1 border-t border-neutral-100 pt-3">
                  {imageRefs.map((ref) => (
                    <div key={ref.id} className="relative aspect-square rounded-lg overflow-hidden border group">
                      <img src={ref.url} className="w-full h-full object-cover" />
                      <button onClick={() => removeImage(ref.id)} className="absolute inset-0 bg-red-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><X size={14} /></button>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={runAnalysis}
                disabled={!isReadyForAnalysis || isAnalyzing || isUploading}
                className={`w-full py-5 rounded-2xl font-black text-base flex flex-col items-center justify-center transition-all ${!isReadyForAnalysis || isAnalyzing || isUploading ? 'bg-neutral-100 text-neutral-400' : 'bg-[#E60000] text-white hover:bg-red-700 shadow-xl active:scale-[0.98]'}`}
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw size={24} className="animate-spin" />
                    <span className="text-[10px] uppercase mt-2 font-black italic">Analyzing {analysisProgress.current} / {analysisProgress.total}</span>
                  </>
                ) : isUploading ? (
                  <>
                    <RefreshCw size={24} className="animate-spin" />
                    <span className="text-[10px] uppercase mt-2 font-black italic">Processing...</span>
                  </>
                ) : (
                  <><Sparkles size={24} className="mb-1" /> <span>GENERATE LISTINGS</span></>
                )}
              </button>
            </div>
          </section>

          {results.length > 0 && (
            <section className="bg-white rounded-[2.5rem] shadow-2xl border border-neutral-100 p-8 space-y-6 animate-in slide-in-from-left duration-300">
              <h2 className="text-xl font-black flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 text-sm">2</span>
                Feature Control
              </h2>
              
              <div className="space-y-4">
                <div className="bg-neutral-50 rounded-2xl p-5 border border-neutral-100">
                   <p className="text-[9px] font-black text-neutral-400 uppercase tracking-widest mb-3">Banner Headlines</p>
                   <div className="space-y-2">
                     {currentSelectedSet?.config.features.map((feat, idx) => (
                       <div key={idx} className="flex items-center gap-2">
                         {editingFeatureIndex?.setId === selectedSetId && editingFeatureIndex?.index === idx ? (
                           <div className="flex-1 flex gap-1">
                             <input 
                               value={editValue}
                               onChange={(e) => setEditValue(e.target.value)}
                               className="flex-1 bg-white border border-blue-400 rounded-lg px-3 py-1.5 text-xs font-bold outline-none"
                               autoFocus
                               onKeyDown={(e) => e.key === 'Enter' && saveEditedFeature()}
                             />
                             <button onClick={saveEditedFeature} className="bg-blue-600 text-white p-1.5 rounded-lg"><Check size={16}/></button>
                           </div>
                         ) : (
                           <>
                             <div className="flex-1 bg-white px-4 py-2 rounded-xl text-xs font-black uppercase text-neutral-800 border border-neutral-100 shadow-sm flex items-center justify-between group overflow-hidden">
                               <span className="truncate mr-2">{feat}</span>
                               <button 
                                 onClick={() => startEditingFeature(selectedSetId!, idx, feat)}
                                 className="opacity-0 group-hover:opacity-100 text-blue-600 p-1 hover:bg-blue-50 rounded shrink-0"
                               >
                                 <Edit3 size={14} />
                               </button>
                             </div>
                             <button onClick={() => toggleFeatureOnBanner(selectedSetId!, feat)} className="text-red-500 p-1.5 shrink-0"><X size={16} /></button>
                           </>
                         )}
                       </div>
                     ))}
                   </div>
                </div>

                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Quick add feature..."
                    value={customFeatureInput}
                    onChange={(e) => setCustomFeatureInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCustomFeatureAdd()}
                    className="flex-1 bg-neutral-50 border border-neutral-100 rounded-xl px-4 py-3 text-xs font-bold outline-none"
                  />
                  <button onClick={handleCustomFeatureAdd} className="bg-neutral-900 text-white p-3 rounded-xl hover:bg-black"><Plus size={18} /></button>
                </div>

                <div className="grid grid-cols-1 gap-1.5 max-h-64 overflow-y-auto pr-2 custom-scrollbar border-t border-neutral-100 pt-4">
                  {MASTER_FEATURES.map((f) => {
                    const isSelected = currentSelectedSet?.config.features.includes(f.label);
                    return (
                      <button
                        key={f.id}
                        onClick={() => selectedSetId && toggleFeatureOnBanner(selectedSetId, f.label)}
                        className={`text-left px-4 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all border ${
                          isSelected ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-neutral-50 border-neutral-100 text-neutral-500 hover:border-blue-200'
                        }`}
                      >
                        {f.label.replace('__', '...')}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </div>

        <div className="lg:col-span-8">
          {results.length > 0 ? (
            <div className="space-y-12 animate-in fade-in duration-500">
              <div className="flex items-end justify-between border-b border-neutral-200 pb-6">
                <div>
                  <h2 className="text-3xl font-black uppercase tracking-tight">Final Images</h2>
                  <p className="text-neutral-400 text-sm mt-1">Review and download the generated marketing assets.</p>
                </div>
                <div className="flex gap-4">
                   <div className="bg-green-50 text-green-700 px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase border border-green-200 flex items-center gap-2">
                      <CheckCircle2 size={16} /> Batch Ready
                   </div>
                </div>
              </div>

              <div className="space-y-12">
                {results.map((item, idx) => (
                  <div 
                    key={item.id} 
                    onClick={() => setSelectedSetId(item.id)}
                    className={`bg-white rounded-[2.5rem] p-6 md:p-10 shadow-xl border-4 transition-all cursor-pointer relative ${
                      selectedSetId === item.id ? 'border-blue-500 scale-[1.01]' : 'border-white hover:border-neutral-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-4">
                        <span className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-black italic ${selectedSetId === item.id ? 'bg-blue-600 text-white' : 'bg-neutral-900 text-white'}`}>#{idx + 1}</span>
                        <h3 className="font-black text-lg uppercase tracking-tight">{idx === 0 ? 'Lead Asset' : `Detail Angle ${idx + 1}`}</h3>
                      </div>
                      <div className="flex gap-2 overflow-hidden">
                        {item.config.features.map(f => (
                          <span key={f} className="px-3.5 py-1.5 bg-red-50 text-[#E60000] text-[9px] font-black rounded-lg uppercase border border-red-100 truncate max-w-[150px]">{f}</span>
                        ))}
                      </div>
                    </div>

                    <BannerCanvas config={item.config} />

                    <div className="mt-8 flex flex-col md:flex-row gap-6 items-center">
                      <div className="flex-1 bg-neutral-50 p-4 rounded-2xl border border-neutral-100 flex items-start gap-3 w-full overflow-hidden text-left">
                         <Sparkles className="text-blue-600 mt-1 shrink-0" size={16} />
                         <div>
                            <p className="text-[9px] font-black uppercase text-neutral-400 tracking-widest mb-1">AI Reasoning</p>
                            <p className="text-[11px] text-neutral-600 leading-relaxed italic line-clamp-2">{item.result.reasoning}</p>
                         </div>
                      </div>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          const link = document.createElement('a');
                          link.download = `johnson-lexus-${idx + 1}.jpg`;
                          link.href = item.config.imageSrc; 
                          link.click();
                        }}
                        className="w-full md:w-auto bg-black text-white px-8 py-4 rounded-xl font-black uppercase text-xs hover:bg-neutral-800 transition-all flex items-center justify-center gap-2.5 shadow-lg shrink-0"
                      >
                        <Download size={18} /> Export Asset
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[600px] flex flex-col items-center justify-center border-4 border-dashed border-neutral-100 rounded-[4rem] bg-neutral-50/20 p-12 text-center">
              <div className="w-28 h-28 bg-white rounded-full shadow-lg flex items-center justify-center mb-8 text-neutral-200"><Images size={50} /></div>
              <h3 className="text-2xl font-black text-neutral-900 uppercase tracking-tight">Service Idle</h3>
              <p className="max-w-md text-sm font-medium text-neutral-400 mt-3 leading-relaxed">Provide the required files to generate images ready to be listed on pre-owned websites.</p>
            </div>
          )}
        </div>
      </main>

      <footer className="py-12 flex flex-col items-center gap-2 text-neutral-400 text-[10px] font-black uppercase tracking-[0.4em] border-t border-neutral-100 mt-12 bg-white">
        <div>JOHNSON LEXUS OF DURHAM</div>
      </footer>
    </div>
  );
}
