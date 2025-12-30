
import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { BannerConfig } from '../types';
import { LEXUS_RED } from '../constants';

interface BannerCanvasProps {
  imageSrc: string;
  config: BannerConfig;
}

export interface BannerCanvasHandle {
  download: () => void;
}

const BannerCanvas = forwardRef<BannerCanvasHandle, BannerCanvasProps>(({ imageSrc, config }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useImperativeHandle(ref, () => ({
    download: () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const link = document.createElement('a');
      link.download = `johnson-lexus-${config.carModel.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      link.click();
    }
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImage = (src: string): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = reject;
      });
    };

    const draw = async () => {
      try {
        const carImg = await loadImage(imageSrc);
        
        // High resolution target
        const targetWidth = 1920;
        const carScale = targetWidth / carImg.width;
        const carHeight = carImg.height * carScale;

        let footerHeight = 0;
        let brandImg: HTMLImageElement | null = null;
        
        // Pre-load branding if exists to calculate canvas size
        if (config.brandingOverlay) {
          brandImg = await loadImage(config.brandingOverlay);
          footerHeight = (brandImg.height / brandImg.width) * targetWidth;
        }

        // Set canvas size: car height + footer height so footer doesn't cover car
        canvas.width = targetWidth;
        canvas.height = carHeight + footerHeight;

        // 1. Draw background car image at the top
        ctx.drawImage(carImg, 0, 0, canvas.width, carHeight);

        // 2. Draw TOP RED BANNER (Procedural overlay at the top)
        // Increased from 0.09 to 0.12 for a bolder look
        const bannerHeight = Math.floor(carHeight * 0.12);
        ctx.fillStyle = LEXUS_RED;
        ctx.fillRect(0, 0, canvas.width, bannerHeight);

        // Features Text
        ctx.fillStyle = '#FFFFFF';
        // INCREASED FONT SIZE: from 0.52 to 0.55 of the (now taller) banner height
        const fontSize = Math.floor(bannerHeight * 0.55);
        ctx.font = `800 ${fontSize}px "Inter", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const featureString = config.features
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
          .join(' • ');

        ctx.fillText(featureString, canvas.width / 2, bannerHeight / 2);

        // 3. Draw USER-UPLOADED L-CERTIFIED BADGE
        // Wedged in the corner of the bottom of the red banner and the side of the image
        if (config.isLCertified && config.lCertBadge) {
          const badgeImg = await loadImage(config.lCertBadge);
          const badgeWidth = Math.floor(canvas.width * 0.18);
          const badgeHeight = (badgeImg.height / badgeImg.width) * badgeWidth;
          
          // Position flush to right edge and flush to bottom of red banner
          const badgeX = canvas.width - badgeWidth;
          const badgeY = bannerHeight;
          
          ctx.drawImage(badgeImg, badgeX, badgeY, badgeWidth, badgeHeight);
        }

        // 4. Draw USER-UPLOADED BRANDING OVERLAY (Appended at bottom)
        if (brandImg) {
          ctx.drawImage(brandImg, 0, carHeight, canvas.width, footerHeight);
        }
      } catch (err) {
        console.error("Error drawing canvas:", err);
      }
    };

    draw();
  }, [imageSrc, config]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden shadow-2xl bg-black/5 p-1">
      <div className="bg-white rounded-xl overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-auto block" />
      </div>
    </div>
  );
});

export default BannerCanvas;
