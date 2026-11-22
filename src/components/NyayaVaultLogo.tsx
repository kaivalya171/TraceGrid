import React from 'react';

interface NyayaVaultLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  textColor?: string;
  subtextColor?: string;
}

export const NyayaVaultLogo: React.FC<NyayaVaultLogoProps> = ({
  className = '',
  size = 42,
  showText = false,
  textColor = 'text-[#0B3B60]',
  subtextColor = 'text-slate-500'
}) => {
  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* Emblem / Shield Icon */}
      <div 
        style={{ width: size, height: size }} 
        className="relative shrink-0 flex items-center justify-center transition-transform duration-200 hover:scale-105"
      >
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full overflow-visible"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Protective Shield Outline */}
          <path
            d="M 18,22 C 34,20 44,14 50,11 C 56,14 66,20 82,22 C 83,56 70,78 50,89 C 30,78 17,56 18,22 Z"
            fill="#FFFFFF"
            stroke="#0B3B60"
            strokeWidth="5"
            strokeLinejoin="round"
          />

          {/* Saffron Chevron Accent */}
          <polygon
            points="38,25 50,18 62,25 50,22"
            fill="#F58220"
          />

          {/* Justice Scales Balance Beam */}
          <path
            d="M 26,38 C 36,34 44,35 50,35 C 56,35 64,34 74,38"
            stroke="#0B3B60"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Left Pan */}
          <line x1="26" y1="38" x2="20" y2="52" stroke="#0B3B60" strokeWidth="2" strokeLinecap="round" />
          <line x1="26" y1="38" x2="32" y2="52" stroke="#0B3B60" strokeWidth="2" strokeLinecap="round" />
          <path d="M 18,52 C 19,60 33,60 34,52 Z" fill="#0B3B60" />

          {/* Right Pan */}
          <line x1="74" y1="38" x2="68" y2="52" stroke="#0B3B60" strokeWidth="2" strokeLinecap="round" />
          <line x1="74" y1="38" x2="80" y2="52" stroke="#0B3B60" strokeWidth="2" strokeLinecap="round" />
          <path d="M 66,52 C 67,60 81,60 82,52 Z" fill="#0B3B60" />

          {/* Center Pillar & Vault Keyhole */}
          <g>
            <rect x="48" y="32" width="4" height="8" rx="1" fill="#0B3B60" />
            <circle cx="50" cy="45" r="9" fill="#0B3B60" />
            <path d="M 45,51 L 55,51 L 58,68 C 58,69 56,70 54,70 L 46,70 C 44,70 42,69 42,68 Z" fill="#0B3B60" />
            <circle cx="50" cy="43.5" r="3" fill="#FFFFFF" />
            <polygon points="48.5,43.5 51.5,43.5 52.8,53 47.2,53" fill="#FFFFFF" />
          </g>
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className={`font-black tracking-tight text-xl ${textColor} leading-none`}>
              R4C <span className="text-[#F58220]">CIPHERCREW</span>
            </span>
          </div>
          <span className={`text-[10px] tracking-wider uppercase font-semibold ${subtextColor} mt-0.5`}>
            Rajasthan Response Grid
          </span>
        </div>
      )}
    </div>
  );
};
export { NyayaVaultLogo as R4CLogo };
