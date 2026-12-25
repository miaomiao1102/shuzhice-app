import React from 'react';

/**
 * Generates an SVG displacement map data-URI with a smooth optical perimeter bevel:
 * - Center stays neutral rgb(128,128,0) so inner text/icons stay razor-sharp.
 * - Perimeter rim bends light inward/outward smoothly along X (Red) and Y (Green) axes.
 */
const BEVEL_MAP_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60" preserveAspectRatio="none">
    <defs>
      <linearGradient id="gx" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="rgb(235,128,0)"/>
        <stop offset="8%" stop-color="rgb(156,128,0)"/>
        <stop offset="18%" stop-color="rgb(128,128,0)"/>
        <stop offset="82%" stop-color="rgb(128,128,0)"/>
        <stop offset="92%" stop-color="rgb(100,128,0)"/>
        <stop offset="100%" stop-color="rgb(21,128,0)"/>
      </linearGradient>
      <linearGradient id="gy" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgb(128,235,0)"/>
        <stop offset="16%" stop-color="rgb(128,154,0)"/>
        <stop offset="30%" stop-color="rgb(128,128,0)"/>
        <stop offset="70%" stop-color="rgb(128,128,0)"/>
        <stop offset="84%" stop-color="rgb(128,102,0)"/>
        <stop offset="100%" stop-color="rgb(128,21,0)"/>
      </linearGradient>
    </defs>
    <rect width="200" height="60" fill="rgb(128,128,0)"/>
    <rect width="200" height="60" fill="url(#gx)" style="mix-blend-mode:normal" opacity="0.55"/>
    <rect width="200" height="60" fill="url(#gy)" opacity="0.55"/>
  </svg>`
);

const BEVEL_DATA_URI = `data:image/svg+xml;charset=utf-8,${BEVEL_MAP_SVG}`;

/**
 * Mounts the shared SVG optical refraction filter used by Chromium liquid-glass controls.
 * Safari & Firefox ignore SVG backdrop-filter URLs and automatically fall back to clean CSS frosted glass.
 */
export const LiquidGlassFilter: React.FC = () => {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      className="fixed w-0 h-0 pointer-events-none overflow-hidden"
    >
      <defs>
        <filter
          id="liquid-glass-refract"
          x="-4%"
          y="-4%"
          width="108%"
          height="108%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={BEVEL_DATA_URI}
            result="bevelMap"
            preserveAspectRatio="none"
            x="0"
            y="0"
            width="100%"
            height="100%"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="bevelMap"
            scale="7"
            xChannelSelector="R"
            yChannelSelector="G"
            result="displaced"
          />
          {/* Subtle optical chromatic dispersion at refracted edges */}
          <feColorMatrix
            in="displaced"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="redChan"
          />
          <feOffset in="redChan" dx="0.65" dy="0" result="redShift" />

          <feColorMatrix
            in="displaced"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="greenChan"
          />

          <feColorMatrix
            in="displaced"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="blueChan"
          />
          <feOffset in="blueChan" dx="-0.65" dy="0" result="blueShift" />

          <feBlend in="redShift" in2="greenChan" mode="screen" result="rg" />
          <feBlend in="rg" in2="blueShift" mode="screen" result="chromatic" />

          {/* Blend gently with displaced base so edges sparkle without hurting readability */}
          <feComponentTransfer in="chromatic" result="chromaticSoft">
            <feFuncA type="linear" slope="0.88" />
          </feComponentTransfer>
          <feComposite in="chromaticSoft" in2="displaced" operator="over" />
        </filter>
      </defs>
    </svg>
  );
};
