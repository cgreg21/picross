import React from 'react';

interface IconProps {
  className?: string;
}

export const PixelFillToolIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Crisp Obsidian Outline */}
    <rect x="3" y="3" width="18" height="18" fill="#0B0E14" />

    {/* Forged Gold Rune Block Body */}
    <rect x="4" y="4" width="16" height="16" fill="#F59E0B" />
    <rect x="4" y="4" width="16" height="2" fill="#FDE68A" />
    <rect x="4" y="4" width="2" height="16" fill="#FDE68A" />
    <rect x="4" y="18" width="16" height="2" fill="#B45309" />
    <rect x="18" y="4" width="2" height="16" fill="#B45309" />
    <rect x="6" y="6" width="12" height="12" fill="#D97706" />
    <rect x="6" y="6" width="11" height="1" fill="#FBBF24" />
    <rect x="6" y="6" width="1" height="11" fill="#FBBF24" />

    {/* Forged Steel Corner Brackets & Rivets */}
    <rect x="4" y="4" width="3" height="3" fill="#64748B" />
    <rect x="4" y="4" width="2" height="1" fill="#E2E8F0" />
    <rect x="5" y="5" width="1" height="1" fill="#FFFBEB" />

    <rect x="17" y="4" width="3" height="3" fill="#64748B" />
    <rect x="17" y="4" width="2" height="1" fill="#CBD5E1" />
    <rect x="18" y="5" width="1" height="1" fill="#FDE68A" />

    <rect x="4" y="17" width="3" height="3" fill="#475569" />
    <rect x="4" y="17" width="1" height="2" fill="#94A3B8" />
    <rect x="5" y="18" width="1" height="1" fill="#F59E0B" />

    <rect x="17" y="17" width="3" height="3" fill="#334155" />
    <rect x="18" y="18" width="1" height="1" fill="#D97706" />

    {/* Inlaid Khazad Diamond Rune */}
    <rect x="11" y="7" width="2" height="1" fill="#78350F" />
    <rect x="10" y="8" width="4" height="1" fill="#78350F" />
    <rect x="9" y="9" width="6" height="6" fill="#78350F" />
    <rect x="10" y="15" width="4" height="1" fill="#78350F" />
    <rect x="11" y="16" width="2" height="1" fill="#78350F" />

    <rect x="11" y="8" width="2" height="8" fill="#FBBF24" />
    <rect x="9" y="10" width="6" height="4" fill="#FBBF24" />
    <rect x="10" y="10" width="4" height="4" fill="#FDE68A" />
    <rect x="11" y="11" width="2" height="2" fill="#FFFBEB" />
  </svg>
);

export const PixelCrossToolIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="cross-steel" x1="5" y1="3" x2="19" y2="21">
        <stop stopColor="#F1F5F9" />
        <stop offset=".42" stopColor="#94A3B8" />
        <stop offset="1" stopColor="#334155" />
      </linearGradient>
      <linearGradient id="cross-bronze" x1="8" y1="5" x2="17" y2="19">
        <stop stopColor="#FDE68A" />
        <stop offset=".5" stopColor="#D97706" />
        <stop offset="1" stopColor="#78350F" />
      </linearGradient>
    </defs>

    <path
      d="M4.2 3.1 7.3 2l4.8 5 4.8-5L20 3.1l-5.1 5.4 5.1 5.4-3.1 1.1-4.8-5-4.8 5-3.1-1.1 5.1-5.4z"
      fill="#0B0E14"
      stroke="#0B0E14"
      strokeWidth="2"
      strokeLinejoin="bevel"
    />
    <path
      d="M4.2 3.1 7.3 2l4.8 5 4.8-5L20 3.1l-5.1 5.4 5.1 5.4-3.1 1.1-4.8-5-4.8 5-3.1-1.1 5.1-5.4z"
      fill="url(#cross-steel)"
      stroke="#1E293B"
      strokeWidth=".7"
      strokeLinejoin="bevel"
    />
    <path
      d="m6 3.3 5.1 5.3m6.9-5.3-5.1 5.3m-6.9 5.1 5.1-5.3m6.9 5.3-5.1-5.3"
      fill="none"
      stroke="#F8FAFC"
      strokeOpacity=".78"
      strokeWidth=".8"
      strokeLinecap="round"
    />
    <path
      d="m7.2 5.5 1.5 1.6m6.6-1.6-1.5 1.6m-5.1 3.2-1.5 1.6m8.1-1.6 1.5 1.6"
      fill="none"
      stroke="url(#cross-bronze)"
      strokeWidth="1.5"
      strokeLinecap="square"
    />
    <path
      d="m12 7.8 3.7 2.7-3.7 5.7-3.7-5.7z"
      fill="#0B0E14"
      stroke="#0B0E14"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="m12 8.5 3 2.1-3 4.6-3-4.6z"
      fill="url(#cross-bronze)"
      stroke="#FDE68A"
      strokeWidth=".55"
      strokeLinejoin="round"
    />
    <path d="m12 9.5 1.4 1.1-1.4 2.4-1.4-2.4z" fill="#EF4444" />
    <circle cx="12" cy="10.6" r=".55" fill="#FECACA" />
  </svg>
);

export const PixelUndoToolIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="undo-steel" x1="5" y1="4" x2="18" y2="20">
        <stop stopColor="#F1F5F9" />
        <stop offset=".45" stopColor="#94A3B8" />
        <stop offset="1" stopColor="#475569" />
      </linearGradient>
      <linearGradient id="undo-gold" x1="4" y1="5" x2="19" y2="19">
        <stop stopColor="#FDE68A" />
        <stop offset=".52" stopColor="#F59E0B" />
        <stop offset="1" stopColor="#92400E" />
      </linearGradient>
    </defs>

    <path
      d="M8.2 5.1A8.1 8.1 0 1 1 4.5 13"
      fill="none"
      stroke="#0B0E14"
      strokeWidth="5"
      strokeLinecap="square"
    />
    <path
      d="M8.2 5.1A8.1 8.1 0 1 1 4.5 13"
      fill="none"
      stroke="url(#undo-gold)"
      strokeWidth="3.1"
      strokeLinecap="square"
    />
    <path
      d="M8.1 5.3A7.8 7.8 0 0 1 18 7.1"
      fill="none"
      stroke="#FFF1B8"
      strokeOpacity=".8"
      strokeWidth=".8"
      strokeLinecap="round"
    />
    <path
      d="m3.3 8.6 5.9-1.2-2.3 5.5z"
      fill="#0B0E14"
      stroke="#0B0E14"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="m3.8 8.7 4.7-1-1.9 4.3z" fill="url(#undo-steel)" />
    <path d="m4.2 8.8 3.1-.7-1.2 2.7z" fill="#F8FAFC" fillOpacity=".8" />
    <path
      d="m12.2 8.1 3.4 2.4v4l-3.4 2.3-3.4-2.3v-4z"
      fill="#0B0E14"
      stroke="#F59E0B"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    <path d="m12.2 9.3 2.2 1.6v2.7l-2.2 1.5L10 13.6v-2.7z" fill="#334155" />
    <path d="m12.2 10.1 1.2 1.1-1.2 2-1.2-2z" fill="#FDE68A" />
    <circle cx="12.2" cy="11.1" r=".45" fill="#FFFBEB" />
    <circle cx="12.2" cy="14.1" r=".5" fill="#D97706" />
  </svg>
);

export const PixelRedoToolIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="redo-steel" x1="6" y1="4" x2="19" y2="20">
        <stop stopColor="#F1F5F9" />
        <stop offset=".45" stopColor="#94A3B8" />
        <stop offset="1" stopColor="#475569" />
      </linearGradient>
      <linearGradient id="redo-gold" x1="5" y1="5" x2="20" y2="19">
        <stop stopColor="#FDE68A" />
        <stop offset=".52" stopColor="#F59E0B" />
        <stop offset="1" stopColor="#92400E" />
      </linearGradient>
    </defs>

    <g transform="translate(24 0) scale(-1 1)">
      <path
        d="M8.2 5.1A8.1 8.1 0 1 1 4.5 13"
        fill="none"
        stroke="#0B0E14"
        strokeWidth="5"
        strokeLinecap="square"
      />
      <path
        d="M8.2 5.1A8.1 8.1 0 1 1 4.5 13"
        fill="none"
        stroke="url(#redo-gold)"
        strokeWidth="3.1"
        strokeLinecap="square"
      />
      <path
        d="M8.1 5.3A7.8 7.8 0 0 1 18 7.1"
        fill="none"
        stroke="#FFF1B8"
        strokeOpacity=".8"
        strokeWidth=".8"
        strokeLinecap="round"
      />
      <path
        d="m3.3 8.6 5.9-1.2-2.3 5.5z"
        fill="#0B0E14"
        stroke="#0B0E14"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="m3.8 8.7 4.7-1-1.9 4.3z" fill="url(#redo-steel)" />
      <path d="m4.2 8.8 3.1-.7-1.2 2.7z" fill="#F8FAFC" fillOpacity=".8" />
      <path
        d="m12.2 8.1 3.4 2.4v4l-3.4 2.3-3.4-2.3v-4z"
        fill="#0B0E14"
        stroke="#F59E0B"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="m12.2 9.3 2.2 1.6v2.7l-2.2 1.5L10 13.6v-2.7z" fill="#334155" />
      <path d="m12.2 10.1 1.2 1.1-1.2 2-1.2-2z" fill="#FDE68A" />
      <circle cx="12.2" cy="11.1" r=".45" fill="#FFFBEB" />
      <circle cx="12.2" cy="14.1" r=".5" fill="#D97706" />
    </g>
  </svg>
);

export const PixelBulbToolIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Warm Light Rays */}
    <rect x="11" y="1" width="2" height="2" fill="#FDE68A" />
    <rect x="4" y="3" width="2" height="2" fill="#FBBF24" />
    <rect x="18" y="3" width="2" height="2" fill="#FBBF24" />
    <rect x="2" y="9" width="2" height="2" fill="#F59E0B" />
    <rect x="20" y="9" width="2" height="2" fill="#F59E0B" />

    {/* Dark Obsidian Outline for Glass Dome & Brass Base */}
    <rect x="8" y="3" width="8" height="2" fill="#0B0E14" />
    <rect x="6" y="5" width="12" height="8" fill="#0B0E14" />
    <rect x="7" y="13" width="10" height="3" fill="#0B0E14" />
    <rect x="8" y="16" width="8" height="6" fill="#0B0E14" />
    <rect x="10" y="21" width="4" height="2" fill="#0B0E14" />

    {/* Glowing Amber-Gold Glass Bulb */}
    <rect x="9" y="4" width="6" height="1" fill="#FDE68A" />
    <rect x="7" y="5" width="10" height="7" fill="#F59E0B" />
    <rect x="8" y="6" width="8" height="5" fill="#FBBF24" />
    <rect x="8" y="12" width="8" height="2" fill="#D97706" />
    <rect x="9" y="14" width="6" height="2" fill="#B45309" />

    {/* Specular Glass Gleam & Glowing Filament */}
    <rect x="9" y="5" width="3" height="1" fill="#FFFFFF" />
    <rect x="8" y="6" width="1" height="3" fill="#FFFFFF" />
    <rect x="10" y="9" width="4" height="2" fill="#FFFBEB" />
    <rect x="11" y="11" width="2" height="3" fill="#FEF3C7" />
    <rect x="10" y="9" width="1" height="1" fill="#FB923C" />
    <rect x="13" y="9" width="1" height="1" fill="#FB923C" />

    {/* Forged Dwarven Brass Screw Base */}
    <rect x="9" y="16" width="6" height="1" fill="#CBD5E1" />
    <rect x="9" y="17" width="6" height="1" fill="#92400E" />
    <rect x="9" y="18" width="6" height="1" fill="#D97706" />
    <rect x="9" y="18" width="2" height="1" fill="#FDE68A" />
    <rect x="9" y="19" width="6" height="1" fill="#78350F" />
    <rect x="9" y="20" width="6" height="1" fill="#B45309" />
    <rect x="10" y="21" width="4" height="1" fill="#64748B" />
  </svg>
);

export const PixelResetToolIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Dark Outline for Circular Forged Loop */}
    <rect x="7" y="3" width="10" height="4" fill="#0B0E14" />
    <rect x="4" y="5" width="5" height="5" fill="#0B0E14" />
    <rect x="15" y="5" width="6" height="6" fill="#0B0E14" />
    <rect x="3" y="9" width="4" height="7" fill="#0B0E14" />
    <rect x="4" y="15" width="5" height="5" fill="#0B0E14" />
    <rect x="7" y="17" width="10" height="4" fill="#0B0E14" />
    <rect x="15" y="14" width="5" height="5" fill="#0B0E14" />
    <rect x="13" y="7" width="8" height="4" fill="#0B0E14" />

    {/* Forged Steel Circular Band */}
    <rect x="8" y="4" width="8" height="2" fill="#CBD5E1" />
    <rect x="5" y="6" width="3" height="3" fill="#94A3B8" />
    <rect x="4" y="9" width="2" height="6" fill="#94A3B8" />
    <rect x="4" y="9" width="1" height="5" fill="#E2E8F0" />
    <rect x="5" y="15" width="3" height="3" fill="#64748B" />
    <rect x="8" y="18" width="8" height="2" fill="#64748B" />
    <rect x="9" y="18" width="6" height="1" fill="#94A3B8" />
    <rect x="16" y="15" width="3" height="3" fill="#475569" />

    {/* Gold & Ruby Forged Arrowhead */}
    <rect x="16" y="5" width="3" height="3" fill="#F59E0B" />
    <rect x="16" y="5" width="2" height="1" fill="#FDE68A" />
    <rect x="18" y="6" width="2" height="3" fill="#D97706" />
    <rect x="14" y="8" width="6" height="2" fill="#F59E0B" />
    <rect x="14" y="8" width="4" height="1" fill="#FDE68A" />

    {/* Cardinal Rivet Dots */}
    <rect x="11" y="4" width="2" height="2" fill="#EF4444" />
    <rect x="11" y="4" width="1" height="1" fill="#FCA5A5" />
    <rect x="4" y="11" width="2" height="2" fill="#F59E0B" />
    <rect x="11" y="18" width="2" height="2" fill="#D97706" />
  </svg>
);

export const PixelBlockIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="12" height="12" fill="currentColor" />
    <rect x="3" y="3" width="10" height="1" fill="#FFFFFF" fillOpacity="0.45" />
    <rect x="3" y="3" width="1" height="10" fill="#FFFFFF" fillOpacity="0.45" />
    <rect x="3" y="12" width="10" height="1" fill="#000000" fillOpacity="0.35" />
    <rect x="12" y="3" width="1" height="10" fill="#000000" fillOpacity="0.35" />
    <rect x="4" y="4" width="1" height="1" fill="#FFFFFF" fillOpacity="0.7" />
    <rect x="11" y="4" width="1" height="1" fill="#FFFFFF" fillOpacity="0.4" />
    <rect x="4" y="11" width="1" height="1" fill="#000000" fillOpacity="0.35" />
    <rect x="11" y="11" width="1" height="1" fill="#000000" fillOpacity="0.35" />
    <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" fillOpacity="0.35" />
  </svg>
);

export const PixelCrossIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="3" height="2" />
    <rect x="11" y="2" width="3" height="2" />
    <rect x="4" y="4" width="2" height="2" />
    <rect x="10" y="4" width="2" height="2" />
    <rect x="6" y="6" width="4" height="4" />
    <rect x="4" y="10" width="2" height="2" />
    <rect x="10" y="10" width="2" height="2" />
    <rect x="2" y="12" width="3" height="2" />
    <rect x="11" y="12" width="3" height="2" />
  </svg>
);

export const PixelHandIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="7" y="1" width="2" height="14" />
    <rect x="1" y="7" width="14" height="2" />
    <rect x="5" y="3" width="6" height="1" />
    <rect x="6" y="2" width="4" height="1" />
    <rect x="5" y="12" width="6" height="1" />
    <rect x="6" y="13" width="4" height="1" />
    <rect x="3" y="5" width="1" height="6" />
    <rect x="2" y="6" width="1" height="4" />
    <rect x="12" y="5" width="1" height="6" />
    <rect x="13" y="6" width="1" height="4" />
  </svg>
);

export const PixelUndoIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="5" y="3" width="2" height="2" />
    <rect x="3" y="5" width="2" height="2" />
    <rect x="1" y="6" width="2" height="2" />
    <rect x="3" y="7" width="2" height="2" />
    <rect x="5" y="9" width="2" height="2" />
    <rect x="3" y="6" width="9" height="2" />
    <rect x="11" y="7" width="2" height="4" />
    <rect x="8" y="11" width="4" height="2" />
  </svg>
);

export const PixelRedoIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="9" y="3" width="2" height="2" />
    <rect x="11" y="5" width="2" height="2" />
    <rect x="13" y="6" width="2" height="2" />
    <rect x="11" y="7" width="2" height="2" />
    <rect x="9" y="9" width="2" height="2" />
    <rect x="4" y="6" width="9" height="2" />
    <rect x="3" y="7" width="2" height="4" />
    <rect x="4" y="11" width="4" height="2" />
  </svg>
);

export const PixelBulbIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Subtle light rays */}
    <rect x="7" y="0" width="2" height="1" fill="currentColor" fillOpacity="0.85" />
    <rect x="3" y="2" width="1" height="1" fill="currentColor" fillOpacity="0.7" />
    <rect x="12" y="2" width="1" height="1" fill="currentColor" fillOpacity="0.7" />
    <rect x="2" y="5" width="1" height="1" fill="currentColor" fillOpacity="0.7" />
    <rect x="13" y="5" width="1" height="1" fill="currentColor" fillOpacity="0.7" />

    {/* Bulb glass dome */}
    <rect x="5" y="2" width="6" height="1" fill="currentColor" />
    <rect x="4" y="3" width="8" height="5" fill="currentColor" />
    <rect x="5" y="8" width="6" height="1" fill="currentColor" />
    <rect x="6" y="9" width="4" height="2" fill="currentColor" />

    {/* Specular gleam & warm filament */}
    <rect x="6" y="3" width="2" height="1" fill="#FFFFFF" fillOpacity="0.75" />
    <rect x="5" y="4" width="1" height="3" fill="#FFFFFF" fillOpacity="0.75" />
    <rect x="7" y="6" width="2" height="3" fill="#FFFBEB" />

    {/* Metallic screw base */}
    <rect x="6" y="11" width="4" height="1" fill="#CBD5E1" />
    <rect x="6" y="12" width="4" height="1" fill="#64748B" />
    <rect x="6" y="13" width="4" height="1" fill="#CBD5E1" />
    <rect x="7" y="14" width="2" height="1" fill="#64748B" />
  </svg>
);

export const PixelZoomIcon: React.FC<IconProps & { zoomed?: boolean }> = ({
  className = 'w-4 h-4',
  zoomed = false,
}) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="4" y="2" width="5" height="2" />
    <rect x="2" y="4" width="2" height="5" />
    <rect x="9" y="4" width="2" height="5" />
    <rect x="4" y="9" width="5" height="2" />
    <rect x="5" y="6" width="3" height="1" />
    {!zoomed && <rect x="6" y="5" width="1" height="3" />}
    <rect x="10" y="10" width="2" height="2" />
    <rect x="12" y="12" width="2" height="2" />
  </svg>
);

export const PixelResetIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="5" y="2" width="6" height="2" />
    <rect x="3" y="4" width="2" height="2" />
    <rect x="11" y="4" width="2" height="3" />
    <rect x="2" y="6" width="2" height="5" />
    <rect x="4" y="11" width="2" height="2" />
    <rect x="6" y="12" width="5" height="2" />
    <rect x="11" y="10" width="2" height="2" />
    <rect x="9" y="6" width="5" height="2" />
    <rect x="12" y="4" width="2" height="2" />
  </svg>
);

export const PixelGridTabIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Top Keystone Arch & Ruby Gem */}
    <rect x="9" y="1" width="6" height="1" fill="#64748B" />
    <rect x="8" y="2" width="8" height="1" fill="#475569" />
    <rect x="11" y="1" width="2" height="2" fill="#EF4444" />
    <rect x="11" y="1" width="1" height="1" fill="#FCA5A5" />

    {/* Granite Slab Body & Bevels */}
    <rect x="2" y="3" width="20" height="19" fill="#334155" />
    <rect x="3" y="2" width="18" height="1" fill="#94A3B8" />
    <rect x="2" y="3" width="1" height="18" fill="#64748B" />
    <rect x="21" y="3" width="1" height="18" fill="#1E293B" />
    <rect x="3" y="21" width="18" height="1" fill="#0F172A" />
    <rect x="3" y="3" width="18" height="18" fill="#475569" />

    {/* Forged Gold Corner Brackets & Rivets */}
    <rect x="2" y="2" width="3" height="3" fill="#D97706" />
    <rect x="3" y="3" width="1" height="1" fill="#FDE68A" />
    <rect x="19" y="2" width="3" height="3" fill="#B45309" />
    <rect x="20" y="3" width="1" height="1" fill="#FBBF24" />
    <rect x="2" y="19" width="3" height="3" fill="#B45309" />
    <rect x="3" y="20" width="1" height="1" fill="#FBBF24" />
    <rect x="19" y="19" width="3" height="3" fill="#92400E" />
    <rect x="20" y="20" width="1" height="1" fill="#D97706" />

    {/* Deep Obsidian Carved Recess */}
    <rect x="4" y="4" width="16" height="16" fill="#0B0E14" />

    {/* Row 1: Gold, Gold, Carved Cross */}
    <rect x="5" y="5" width="4" height="4" fill="#F59E0B" />
    <rect x="5" y="5" width="4" height="1" fill="#FDE68A" />
    <rect x="5" y="5" width="1" height="4" fill="#FDE68A" />
    <rect x="5" y="8" width="4" height="1" fill="#B45309" />
    <rect x="8" y="5" width="1" height="4" fill="#B45309" />
    <rect x="6" y="6" width="1" height="1" fill="#FFFBEB" />

    <rect x="10" y="5" width="4" height="4" fill="#F59E0B" />
    <rect x="10" y="5" width="4" height="1" fill="#FDE68A" />
    <rect x="10" y="5" width="1" height="4" fill="#FDE68A" />
    <rect x="10" y="8" width="4" height="1" fill="#B45309" />
    <rect x="13" y="5" width="1" height="4" fill="#B45309" />
    <rect x="11" y="6" width="1" height="1" fill="#FFFBEB" />

    <rect x="15" y="5" width="4" height="4" fill="#161D2B" />
    <rect x="16" y="6" width="2" height="2" fill="#475569" />

    {/* Row 2: Carved Cross, Emerald Mithril Center, Gold */}
    <rect x="5" y="10" width="4" height="4" fill="#161D2B" />
    <rect x="6" y="11" width="2" height="2" fill="#475569" />

    <rect x="10" y="10" width="4" height="4" fill="#10B981" />
    <rect x="10" y="10" width="4" height="1" fill="#6EE7B7" />
    <rect x="10" y="10" width="1" height="4" fill="#6EE7B7" />
    <rect x="10" y="13" width="4" height="1" fill="#047857" />
    <rect x="13" y="10" width="1" height="4" fill="#047857" />
    <rect x="11" y="11" width="1" height="1" fill="#ECFDF5" />

    <rect x="15" y="10" width="4" height="4" fill="#F59E0B" />
    <rect x="15" y="10" width="4" height="1" fill="#FDE68A" />
    <rect x="15" y="10" width="1" height="4" fill="#FDE68A" />
    <rect x="15" y="13" width="4" height="1" fill="#B45309" />
    <rect x="18" y="10" width="1" height="4" fill="#B45309" />
    <rect x="16" y="11" width="1" height="1" fill="#FFFBEB" />

    {/* Row 3: Gold, Carved Cross, Gold */}
    <rect x="5" y="15" width="4" height="4" fill="#F59E0B" />
    <rect x="5" y="15" width="4" height="1" fill="#FDE68A" />
    <rect x="5" y="15" width="1" height="4" fill="#FDE68A" />
    <rect x="5" y="18" width="4" height="1" fill="#B45309" />
    <rect x="8" y="15" width="1" height="4" fill="#B45309" />
    <rect x="6" y="16" width="1" height="1" fill="#FFFBEB" />

    <rect x="10" y="15" width="4" height="4" fill="#161D2B" />
    <rect x="11" y="16" width="2" height="2" fill="#475569" />

    <rect x="15" y="15" width="4" height="4" fill="#F59E0B" />
    <rect x="15" y="15" width="4" height="1" fill="#FDE68A" />
    <rect x="15" y="15" width="1" height="4" fill="#FDE68A" />
    <rect x="15" y="18" width="4" height="1" fill="#B45309" />
    <rect x="18" y="15" width="1" height="4" fill="#B45309" />
    <rect x="16" y="16" width="1" height="1" fill="#FFFBEB" />
  </svg>
);

export const PixelForgeTabIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Poised Dwarven Forge Hammer */}
    <rect x="5" y="2" width="6" height="6" fill="#64748B" />
    <rect x="4" y="3" width="8" height="4" fill="#94A3B8" />
    <rect x="5" y="2" width="6" height="1" fill="#E2E8F0" />
    <rect x="5" y="7" width="6" height="1" fill="#334155" />
    <rect x="5" y="3" width="1" height="4" fill="#F59E0B" />
    <rect x="10" y="3" width="1" height="4" fill="#D97706" />
    <rect x="7" y="4" width="2" height="2" fill="#FDE68A" />

    {/* Oak Handle & Brass Pommel */}
    <rect x="11" y="4" width="1" height="2" fill="#F59E0B" />
    <rect x="12" y="4" width="8" height="2" fill="#92400E" />
    <rect x="12" y="4" width="8" height="1" fill="#B45309" />
    <rect x="12" y="5" width="8" height="1" fill="#451A03" />
    <rect x="20" y="4" width="2" height="3" fill="#F59E0B" />
    <rect x="20" y="4" width="2" height="1" fill="#FDE68A" />

    {/* Glowing Hot Ingot & Flying Sparks */}
    <rect x="7" y="10" width="4" height="1" fill="#F97316" />
    <rect x="8" y="10" width="2" height="1" fill="#FFFBEB" />
    <rect x="3" y="9" width="1" height="1" fill="#FB923C" />
    <rect x="5" y="9" width="1" height="1" fill="#FDE68A" />
    <rect x="13" y="9" width="1" height="1" fill="#FFFBEB" />
    <rect x="15" y="8" width="1" height="1" fill="#F97316" />

    {/* Dwarven Steel Anvil Horn & Striking Table */}
    <rect x="1" y="12" width="4" height="1" fill="#CBD5E1" />
    <rect x="2" y="13" width="4" height="1" fill="#94A3B8" />
    <rect x="4" y="14" width="2" height="1" fill="#475569" />
    <rect x="5" y="11" width="16" height="1" fill="#E2E8F0" />
    <rect x="5" y="12" width="16" height="2" fill="#94A3B8" />
    <rect x="6" y="14" width="13" height="2" fill="#64748B" />
    <rect x="18" y="12" width="3" height="2" fill="#475569" />

    {/* Forged Gold Rune Inlay on Anvil */}
    <rect x="11" y="13" width="2" height="2" fill="#F59E0B" />
    <rect x="11" y="13" width="1" height="1" fill="#FDE68A" />

    {/* Anvil Waist & Flared Base */}
    <rect x="9" y="16" width="7" height="3" fill="#475569" />
    <rect x="9" y="16" width="2" height="3" fill="#64748B" />
    <rect x="14" y="16" width="2" height="3" fill="#1E293B" />
    <rect x="6" y="19" width="13" height="1" fill="#64748B" />
    <rect x="5" y="20" width="15" height="2" fill="#475569" />
    <rect x="5" y="22" width="15" height="1" fill="#1E293B" />

    {/* Forge Brazier Embers at Base */}
    <rect x="2" y="20" width="3" height="3" fill="#DC2626" />
    <rect x="2" y="19" width="2" height="2" fill="#F97316" />
    <rect x="3" y="20" width="1" height="1" fill="#FDE68A" />
    <rect x="20" y="21" width="2" height="2" fill="#DC2626" />
    <rect x="20" y="20" width="1" height="1" fill="#FBBF24" />
  </svg>
);

export const PixelCrownTabIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Crimson Royal Velvet Cushion */}
    <rect x="6" y="10" width="12" height="5" fill="#7F1D1D" />
    <rect x="8" y="9" width="8" height="2" fill="#991B1B" />

    {/* Sweeping Ivory Dwarven Horns */}
    <rect x="2" y="4" width="2" height="2" fill="#F8FAFC" />
    <rect x="1" y="6" width="3" height="4" fill="#E2E8F0" />
    <rect x="2" y="10" width="3" height="4" fill="#CBD5E1" />
    <rect x="1" y="6" width="1" height="4" fill="#FFFFFF" />
    <rect x="3" y="13" width="3" height="2" fill="#D97706" />

    <rect x="20" y="4" width="2" height="2" fill="#F8FAFC" />
    <rect x="20" y="6" width="3" height="4" fill="#CBD5E1" />
    <rect x="19" y="10" width="3" height="4" fill="#94A3B8" />
    <rect x="21" y="5" width="1" height="4" fill="#F8FAFC" />
    <rect x="18" y="13" width="3" height="2" fill="#B45309" />

    {/* Side Forged Gold Crown Peaks */}
    <rect x="6" y="7" width="3" height="7" fill="#F59E0B" />
    <rect x="6" y="7" width="2" height="1" fill="#FDE68A" />
    <rect x="8" y="8" width="1" height="6" fill="#B45309" />

    <rect x="15" y="7" width="3" height="7" fill="#F59E0B" />
    <rect x="16" y="7" width="2" height="1" fill="#FDE68A" />
    <rect x="17" y="8" width="1" height="6" fill="#B45309" />

    {/* Tall Central Royal Khazad Peak */}
    <rect x="11" y="2" width="2" height="2" fill="#FDE68A" />
    <rect x="10" y="4" width="4" height="10" fill="#F59E0B" />
    <rect x="10" y="4" width="1" height="10" fill="#FDE68A" />
    <rect x="13" y="4" width="1" height="10" fill="#B45309" />

    {/* Central Emerald Mithril Jewel */}
    <rect x="11" y="6" width="2" height="3" fill="#10B981" />
    <rect x="11" y="6" width="1" height="1" fill="#ECFDF5" />
    <rect x="11" y="8" width="2" height="1" fill="#047857" />

    {/* Heavy Forged Gold Headband & Rim */}
    <rect x="4" y="14" width="16" height="1" fill="#FDE68A" />
    <rect x="4" y="15" width="16" height="4" fill="#F59E0B" />
    <rect x="17" y="15" width="3" height="4" fill="#D97706" />
    <rect x="3" y="19" width="18" height="2" fill="#B45309" />
    <rect x="4" y="19" width="16" height="1" fill="#D97706" />
    <rect x="3" y="21" width="18" height="1" fill="#78350F" />

    {/* Inlaid Rubies & Diamond Studs */}
    <rect x="6" y="16" width="2" height="2" fill="#EF4444" />
    <rect x="6" y="16" width="1" height="1" fill="#FCA5A5" />

    <rect x="11" y="16" width="2" height="2" fill="#FEF3C7" />
    <rect x="11" y="16" width="1" height="1" fill="#FFFFFF" />

    <rect x="16" y="16" width="2" height="2" fill="#EF4444" />
    <rect x="16" y="16" width="1" height="1" fill="#FCA5A5" />
  </svg>
);

export const PixelCodexTabIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Heavy Leather Book Cover & Outline */}
    <rect x="3" y="2" width="17" height="18" fill="#451A03" />
    <rect x="5" y="2" width="14" height="16" fill="#7C2D12" />
    <rect x="6" y="3" width="12" height="14" fill="#9A3412" />
    <rect x="6" y="3" width="11" height="1" fill="#C2410C" />

    {/* Thick Spine & Gold Binding Bands */}
    <rect x="3" y="2" width="3" height="19" fill="#451A03" />
    <rect x="4" y="3" width="1" height="17" fill="#7C2D12" />
    <rect x="3" y="5" width="3" height="2" fill="#D97706" />
    <rect x="3" y="5" width="2" height="1" fill="#FDE68A" />
    <rect x="3" y="10" width="3" height="2" fill="#D97706" />
    <rect x="3" y="10" width="2" height="1" fill="#FDE68A" />
    <rect x="3" y="15" width="3" height="2" fill="#D97706" />
    <rect x="3" y="15" width="2" height="1" fill="#FDE68A" />

    {/* Stacked Parchment Page Block */}
    <rect x="5" y="18" width="15" height="3" fill="#CBD5E1" />
    <rect x="6" y="18" width="13" height="1" fill="#FEF3C7" />
    <rect x="6" y="20" width="13" height="1" fill="#94A3B8" />
    <rect x="19" y="4" width="1" height="15" fill="#E2E8F0" />
    <rect x="4" y="21" width="16" height="1" fill="#334155" />

    {/* Forged Steel Corner Plates */}
    <rect x="16" y="2" width="3" height="3" fill="#94A3B8" />
    <rect x="17" y="2" width="2" height="1" fill="#E2E8F0" />
    <rect x="17" y="3" width="1" height="1" fill="#F59E0B" />

    <rect x="16" y="15" width="3" height="3" fill="#64748B" />
    <rect x="17" y="15" width="2" height="1" fill="#94A3B8" />
    <rect x="17" y="16" width="1" height="1" fill="#D97706" />

    {/* Brass Lock Clasp */}
    <rect x="18" y="8" width="4" height="5" fill="#D97706" />
    <rect x="18" y="8" width="4" height="1" fill="#FDE68A" />
    <rect x="18" y="12" width="4" height="1" fill="#92400E" />
    <rect x="20" y="10" width="1" height="2" fill="#0B0E14" />
    <rect x="19" y="9" width="1" height="1" fill="#FFFBEB" />

    {/* Gold Frame & Glowing Emerald Mithril Diamond Rune */}
    <rect x="11" y="5" width="2" height="1" fill="#F59E0B" />
    <rect x="10" y="6" width="4" height="1" fill="#FDE68A" />
    <rect x="9" y="7" width="6" height="1" fill="#F59E0B" />
    <rect x="8" y="8" width="8" height="4" fill="#D97706" />
    <rect x="9" y="12" width="6" height="1" fill="#F59E0B" />
    <rect x="10" y="13" width="4" height="1" fill="#B45309" />
    <rect x="11" y="14" width="2" height="1" fill="#92400E" />

    <rect x="11" y="7" width="2" height="6" fill="#047857" />
    <rect x="10" y="8" width="4" height="4" fill="#10B981" />
    <rect x="11" y="9" width="2" height="2" fill="#6EE7B7" />
    <rect x="11" y="9" width="1" height="1" fill="#ECFDF5" />
  </svg>
);

export const PixelSparkleIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="7" y="1" width="2" height="14" />
    <rect x="1" y="7" width="14" height="2" />
    <rect x="5" y="5" width="6" height="6" />
    <rect x="3" y="3" width="2" height="2" opacity="0.6" />
    <rect x="11" y="11" width="2" height="2" opacity="0.6" />
    <rect x="11" y="3" width="2" height="2" opacity="0.6" />
    <rect x="3" y="11" width="2" height="2" opacity="0.6" />
  </svg>
);

export const PixelHammerIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    {/* Heavy Dwarven Hammer Head */}
    <rect x="3" y="2" width="10" height="5" />
    <rect x="2" y="3" width="1" height="3" />
    <rect x="13" y="3" width="1" height="3" />
    <rect x="4" y="3" width="8" height="1" fill="#FFFFFF" fillOpacity="0.4" />
    <rect x="7" y="4" width="2" height="2" fill="#0B0E14" fillOpacity="0.45" />
    {/* Shaft */}
    <rect x="7" y="7" width="2" height="6" />
    <rect x="6" y="13" width="4" height="2" />
  </svg>
);

export const PixelChaliceIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="3" y="2" width="10" height="2" />
    <rect x="4" y="4" width="8" height="3" />
    <rect x="5" y="7" width="6" height="2" />
    <rect x="1" y="3" width="2" height="3" />
    <rect x="13" y="3" width="2" height="3" />
    <rect x="7" y="9" width="2" height="3" />
    <rect x="4" y="12" width="8" height="2" />
  </svg>
);

export const PixelSettingsIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="6" y="1" width="4" height="2" />
    <rect x="6" y="13" width="4" height="2" />
    <rect x="1" y="6" width="2" height="4" />
    <rect x="13" y="6" width="2" height="4" />
    <rect x="3" y="3" width="2" height="2" />
    <rect x="11" y="3" width="2" height="2" />
    <rect x="3" y="11" width="2" height="2" />
    <rect x="11" y="11" width="2" height="2" />
    <rect x="4" y="4" width="8" height="8" />
    <rect x="6" y="6" width="4" height="4" fill="#0B0E14" />
  </svg>
);

export const PixelShieldIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="3" y="2" width="10" height="2" />
    <rect x="2" y="4" width="12" height="5" />
    <rect x="3" y="9" width="10" height="2" />
    <rect x="5" y="11" width="6" height="2" />
    <rect x="7" y="13" width="2" height="2" />
    <rect x="7" y="4" width="2" height="6" fill="#0B0E14" fillOpacity="0.45" />
    <rect x="5" y="6" width="6" height="2" fill="#0B0E14" fillOpacity="0.45" />
  </svg>
);

export const PixelCheckScrollIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="12" height="12" fillOpacity="0.25" />
    <rect x="2" y="2" width="12" height="2" />
    <rect x="2" y="12" width="12" height="2" />
    <rect x="2" y="2" width="2" height="12" />
    <rect x="12" y="2" width="2" height="12" />
    <rect x="4" y="8" width="2" height="2" />
    <rect x="6" y="10" width="2" height="2" />
    <rect x="8" y="8" width="2" height="2" />
    <rect x="10" y="6" width="2" height="2" />
  </svg>
);

export const PixelSpeakerIcon: React.FC<IconProps & { muted?: boolean }> = ({
  className = 'w-5 h-5',
  muted = false,
}) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="2" y="6" width="3" height="4" />
    <rect x="5" y="4" width="2" height="8" />
    <rect x="7" y="2" width="2" height="12" />
    {muted ? (
      <>
        <rect x="11" y="5" width="2" height="2" fill="#EF4444" />
        <rect x="13" y="7" width="2" height="2" fill="#EF4444" />
        <rect x="11" y="9" width="2" height="2" fill="#EF4444" />
        <rect x="13" y="5" width="2" height="2" fill="#EF4444" opacity="0.6" />
        <rect x="11" y="7" width="2" height="2" fill="#EF4444" opacity="0.6" />
        <rect x="13" y="9" width="2" height="2" fill="#EF4444" opacity="0.6" />
      </>
    ) : (
      <>
        <rect x="11" y="6" width="1" height="4" />
        <rect x="13" y="4" width="1" height="8" />
      </>
    )}
  </svg>
);

export const PixelBookIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={className}
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="5" height="11" />
    <rect x="9" y="2" width="5" height="11" />
    <rect x="7" y="3" width="2" height="11" />
    <rect x="3" y="4" width="3" height="1" fill="#0B0E14" fillOpacity="0.45" />
    <rect x="3" y="6" width="3" height="1" fill="#0B0E14" fillOpacity="0.45" />
    <rect x="10" y="4" width="3" height="1" fill="#0B0E14" fillOpacity="0.45" />
    <rect x="10" y="6" width="3" height="1" fill="#0B0E14" fillOpacity="0.45" />
  </svg>
);

export const DwarfFrameCorners: React.FC<{
  size?: 'sm' | 'md';
  tone?: 'steel' | 'gold';
}> = ({ size = 'md', tone = 'gold' }) => {
  const dim = size === 'sm' ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5';
  const bracket = tone === 'gold' ? '#D97706' : '#64748B';
  const highlight = tone === 'gold' ? '#FDE68A' : '#CBD5E1';
  const rivet = tone === 'gold' ? '#FBBF24' : '#94A3B8';

  const cornerSvg = (flipX: boolean, flipY: boolean) => (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className={`${dim} ${
        flipX && flipY
          ? 'scale-x-[-1] scale-y-[-1]'
          : flipX
            ? 'scale-x-[-1]'
            : flipY
              ? 'scale-y-[-1]'
              : ''
      }`}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="9" height="2" fill={bracket} />
      <rect x="0" y="0" width="2" height="9" fill={bracket} />
      <rect x="0" y="0" width="8" height="1" fill={highlight} />
      <rect x="0" y="0" width="1" height="8" fill={highlight} />
      <rect x="2" y="2" width="3" height="3" fill="#0B0E14" />
      <rect x="2" y="2" width="2" height="2" fill={rivet} />
      <rect x="2" y="2" width="1" height="1" fill="#FFFBEB" />
    </svg>
  );

  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-20"
      >
        {cornerSvg(false, false)}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 z-20"
      >
        {cornerSvg(true, false)}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-20"
      >
        {cornerSvg(false, true)}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 z-20"
      >
        {cornerSvg(true, true)}
      </span>
    </>
  );
};

export const DwarfButtonStuds: React.FC<{ gold?: boolean }> = ({ gold = false }) => {
  const color = gold ? 'bg-[#FEF3C7]/75' : 'bg-[#94A3B8]/55';
  const shadow = gold ? 'bg-[#78350F]/65' : 'bg-[#0B0E14]/65';
  return (
    <>
      <span aria-hidden="true" className={`pointer-events-none absolute top-1 left-1 w-1 h-1 ${color}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute top-1 right-1 w-1 h-1 ${color}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute bottom-1 left-1 w-1 h-1 ${shadow}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute bottom-1 right-1 w-1 h-1 ${shadow}`} />
    </>
  );
};
