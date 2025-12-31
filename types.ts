
export interface CarFeature {
  id: string;
  label: string;
  isDynamic?: boolean;
}

export interface BannerConfig {
  id: string;
  imageSrc: string;
  features: string[];
  carModel: string;
  warrantyYear?: string;
  wheelSize?: string;
  brandingOverlay: string; // Mandatory base64 string
  lCertifiedLogo: string;  // Mandatory base64 string
  showOverlays: boolean;   // Only true for the first image
}

export interface AnalysisResult {
  detectedFeatures: string[];
  confidence: number;
  reasoning: string;
}

export interface ImageAnalysisSet {
  id: string;
  originalImage: string;
  result: AnalysisResult;
  config: BannerConfig;
}
