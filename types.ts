
export interface CarFeature {
  id: string;
  label: string;
  isDynamic?: boolean;
}

export interface BannerConfig {
  features: string[];
  carModel: string;
  isLCertified: boolean;
  warrantyYear?: string;
  wheelSize?: string;
  brandingOverlay?: string; // Base64 string for the bottom branding image
  lCertBadge?: string;      // Base64 string for the L-Certified badge image
}

export interface AnalysisResult {
  detectedFeatures: string[];
  isLCertified: boolean;
  confidence: number;
  reasoning: string;
}
