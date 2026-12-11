import React, { useEffect, useState } from 'react';

/**
 * Generates a single-pass SDF normal map for smooth curved-edge liquid glass
 * refraction without RGB channel separation (preventing color fringes).
 */
function buildDisplacementDataUrl(width, height, radius, bezel, plateauWarp = 0.08) {
  const w = Math.max(64, Math.min(640, Math.round(width)));
  const h = Math.max(32, Math.min(480, Math.round(height)));
  const scaleX = w / Math.max(1, width);
  const scaleY = h / Math.max(1, height);
  const r = Math.min(Math.min(w, h) * 0.5, radius * Math.min(scaleX, scaleY));
  const bez = Math.max(8, Math.min(Math.min(w, h) * 0.48, bezel * Math.min(scaleX, scaleY)));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;

  const halfW = w * 0.5;
  const halfH = h * 0.5;
  const boxX = halfW - r;
  const boxY = halfH - r;

  const distInward = (px, py) => {
    const qx = Math.abs(px - halfW) - boxX;
    const qy = Math.abs(py - halfH) - boxY;
    const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
    const inn = Math.min(Math.max(qx, qy), 0);
    return -(out + inn);
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const d = distInward(x + 0.5, y + 0.5);

      if (d <= 0) {
        data[idx] = 128;
        data[idx + 1] = 128;
        data[idx + 2] = 128;
        data[idx + 3] = 255;
        continue;
      }

      const nx = distInward(x + 1.5, y + 0.5) - distInward(x - 0.5, y + 0.5);
      const ny = distInward(x + 0.5, y + 1.5) - distInward(x + 0.5, y - 0.5);
      const len = Math.hypot(nx, ny) || 1;

      const cx = (x + 0.5 - halfW) / halfW;
      const cy = (y + 0.5 - halfH) / halfH;

      let dx = 0;
      let dy = 0;

      if (d < bez) {
        const t = d / bez;
        // Fade displacement smoothly to 0 at the outermost edge so sampling stays in-bounds
        const edgeFade = Math.min(1, t / 0.18);
        const rimCurve = edgeFade * Math.pow(1 - t, 1.45);
        dx = (nx / len) * rimCurve + -cx * plateauWarp * t;
        dy = (ny / len) * rimCurve + -cy * plateauWarp * t;
      } else {
        dx = -cx * plateauWarp;
        dy = -cy * plateauWarp;
      }

      data[idx] = Math.max(0, Math.min(255, Math.round(128 + dx * 127)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + dy * 127)));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

export default function LiquidGlassFilter({ navRef }) {
  const [navMapUrl, setNavMapUrl] = useState('');
  const [tileMapUrl, setTileMapUrl] = useState('');

  useEffect(() => {
    setTileMapUrl(buildDisplacementDataUrl(380, 320, 24, 36, 0.14));
  }, []);

  useEffect(() => {
    const el = navRef?.current;
    if (!el) return;

    const updateNavMap = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        setNavMapUrl(
          buildDisplacementDataUrl(rect.width, rect.height, rect.height * 0.5, 24, 0.12)
        );
      }
    };

    updateNavMap();
    const ro = new ResizeObserver(updateNavMap);
    ro.observe(el);
    return () => ro.disconnect();
  }, [navRef]);

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{
        position: 'fixed',
        width: 0,
        height: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <defs>
        {navMapUrl && (
          <filter
            id="liquid-glass-nav"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="soft" />
            <feImage
              href={navMapUrl}
              x="0"
              y="0"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="dispMap"
            />
            <feDisplacementMap
              in="soft"
              in2="dispMap"
              scale="30"
              xChannelSelector="R"
              yChannelSelector="G"
              result="warped"
            />
            <feColorMatrix
              in="warped"
              type="saturate"
              values="1.35"
              result="final"
            />
          </filter>
        )}

        {tileMapUrl && (
          <filter
            id="liquid-glass-tile"
            x="-12%"
            y="-12%"
            width="124%"
            height="124%"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={tileMapUrl}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="dispMap"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="dispMap"
              scale="28"
              xChannelSelector="R"
              yChannelSelector="G"
              result="warped"
            />
          </filter>
        )}
      </defs>
    </svg>
  );
}
