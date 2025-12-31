
import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { BannerConfig } from '../types';
import { LEXUS_RED } from '../constants';

interface BannerCanvasProps {
  config: BannerConfig;
}

export interface BannerCanvasHandle {
  download: () => void;
  getDataUrl: () => string | undefined;
}

const BannerCanvas = forwardRef<BannerCanvasHandle, BannerCanvasProps>(({ config }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useImperativeHandle(ref, () => ({
    download: () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const link = document.createElement('a');
      link.download = `johnson-lexus-export-${Date.now()}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      link.click();
    },
    getDataUrl: () => canvasRef.current?.toDataURL('image/jpeg', 0.95)
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let isCancelled = false;

    const loadImage = (src: string): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        if (!src) {
          reject(new Error("Empty image source"));
          return;
        }
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load: ${src.substring(0, 30)}...`));
      });
    };

    const draw = async () => {
      try {
        // Essential Layer: Main Car Image
        const carImg = await loadImage(config.imageSrc);
        if (isCancelled) return;

        const targetWidth = 1920;
        const carScale = targetWidth / carImg.width;
        const carHeight = carImg.height * carScale;
        
        let footerHeight = 0;
        let brandImg: HTMLImageElement | null = null;
        let lCertImg: HTMLImageElement | null = null;

        // Optional Layers: Overlays
        if (config.showOverlays) {
          try {
            if (config.brandingOverlay) {
                brandImg = await loadImage(config.brandingOverlay);
                if (brandImg) {
                    footerHeight = (brandImg.height / brandImg.width) * targetWidth;
                }
            }
            if (config.lCertifiedLogo) {
                lCertImg = await loadImage(config.lCertifiedLogo);
            }
          } catch (e) {
            console.warn("One or more overlays failed to load, proceeding with available assets", e);
          }
        }

        if (isCancelled) return;

        // Set dimensions
        canvas.width = targetWidth;
        canvas.height = Math.floor(carHeight + footerHeight);

        // Fill background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw Car
        ctx.drawImage(carImg, 0, 0, canvas.width, carHeight);

        // Sales Banner
        const bannerHeight = Math.floor(carHeight * 0.12);
        ctx.fillStyle = LEXUS_RED;
        ctx.fillRect(0, 0, canvas.width, bannerHeight);

        // Features Text
        const featureString = (config.features || [])
          .map(f => {
            let label = f.toUpperCase();
            if (label.includes('__')) {
              if (label.includes('WARRANTY')) {
                label = label.replace('__', config.warrantyYear || '2030');
              } else if (label.includes('WHEELS')) {
                label = label.replace('__', config.wheelSize || '20');
              }
            }
            return label;
          })
          .join('  /  ');

        if (featureString) {
          let fontSize = Math.floor(bannerHeight * 0.55);
          const minFontSize = 32;
          const maxWidth = canvas.width * 0.94;

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FFFFFF';
          
          const getFont = (size: number) => `800 ${size}px "Inter", sans-serif`;
          
          let currentSize = fontSize;
          ctx.font = getFont(currentSize);
          while (ctx.measureText(featureString).width > maxWidth && currentSize > minFontSize) {
            currentSize -= 2;
            ctx.font = getFont(currentSize);
          }
          
          ctx.shadowColor = 'rgba(0,0,0,0.3)';
          ctx.shadowBlur = 6;
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;
          ctx.fillText(featureString, canvas.width / 2, bannerHeight / 2);
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
        }

        // Overlay Finalization
        if (config.showOverlays) {
          if (lCertImg) {
            const badgeWidth = targetWidth * 0.16;
            const badgeHeight = (lCertImg.height / lCertImg.width) * badgeWidth;
            // Wedged perfectly between the bottom of the red banner and the right side of the image
            ctx.drawImage(lCertImg, canvas.width - badgeWidth, bannerHeight, badgeWidth, badgeHeight);
          }
          if (brandImg) {
            ctx.drawImage(brandImg, 0, carHeight, canvas.width, footerHeight);
          }
        }
        
      } catch (err) {
        console.error("Canvas rendering failed:", err);
      }
    };

    draw();

    return () => {
      isCancelled = true;
    };
  }, [config]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden shadow-2xl bg-neutral-100 p-0.5 border border-neutral-200">
      <canvas ref={canvasRef} className="w-full h-auto block" />
    </div>
  );
});

export default BannerCanvas;
