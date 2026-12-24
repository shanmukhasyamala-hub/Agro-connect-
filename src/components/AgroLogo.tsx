import React, { useState } from 'react';
import { ShieldCheck, Tractor } from 'lucide-react';

interface AgroLogoProps {
  showSubtext?: boolean;
  compact?: boolean;
}

export const AgroLogo: React.FC<AgroLogoProps> = ({ showSubtext = false, compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      {/* Minimalist Deep Forest Green tractor silhouette integrated with linkage + leaf */}
      <svg
        width={compact ? 30 : 36}
        height={compact ? 24 : 28}
        viewBox="0 0 64 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Cab roof & pillars */}
        <path
          d="M15 8H32L36 22H13L15 8Z"
          stroke="#143A28"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <line x1="23" y1="8" x2="23" y2="22" stroke="#143A28" strokeWidth="2.4" />
        {/* Exhaust stack */}
        <path
          d="M41 21V13C41 11.8 42.1 10.8 43.4 10.6"
          stroke="#143A28"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Tractor hood / body */}
        <path
          d="M11 22H47C51.2 22 54 24.8 54 28.5V31H35C33.2 26.5 28.8 23.5 23.5 23.5C18.2 23.5 13.7 26.5 11.8 31H9V24.5C9 23.1 9.9 22 11 22Z"
          fill="#143A28"
        />
        {/* Rear large wheel */}
        <circle cx="20" cy="34" r="10.5" stroke="#143A28" strokeWidth="4.2" fill="#FAF9F5" />
        <circle cx="20" cy="34" r="3" fill="#143A28" />
        {/* Front wheel */}
        <circle cx="51" cy="37" r="7" stroke="#143A28" strokeWidth="3.8" fill="#FAF9F5" />
        <circle cx="51" cy="37" r="2" fill="#143A28" />
        {/* Integrated linkage bar connecting rear hub to leaf sprout */}
        <path
          d="M20 34H34.5C36.8 34 38.4 32.3 39.2 30.2"
          stroke="#2D5A43"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="35.5" cy="34" r="2.2" fill="#FAF9F5" stroke="#2D5A43" strokeWidth="2" />
        {/* Integrated leaf silhouette rising cleanly into chassis */}
        <path
          d="M37.5 31.5C38.5 25.5 43.2 22.8 47.5 23.5C46.5 28 42.5 31.8 37.5 31.5Z"
          fill="#FAF9F5"
          stroke="#2D5A43"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`${compact ? 'text-[16px] sm:text-[18.5px]' : 'text-[19px]'} tracking-[-0.02em] text-[#143A28]`}>
          <strong className="font-bold mr-0.5 sm:mr-1">Agro</strong>
          <span className="font-normal">Connect</span>
        </span>
        {showSubtext && (
          <span className="mt-1 text-[9.5px] font-medium tracking-[0.12em] text-[#4C5C53]">
            FARM EQUIPMENT NETWORK • EST. 2026
          </span>
        )}
      </span>
    </span>
  );
};

interface VerifiedBadgeProps {
  label?: string;
  size?: 'sm' | 'md';
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  label = 'Verified Owner',
  size = 'sm',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1 font-medium text-[#9A6B12] whitespace-nowrap shrink-0 ${
        size === 'md' ? 'text-[13px]' : 'text-[12px]'
      }`}
    >
      <ShieldCheck
        className={`${size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-[#D99B26] shrink-0`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
};

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE3] text-[#2D5A43] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Tractor className="w-8 h-8 mb-2 opacity-70" aria-hidden="true" />
        <span className="text-xs font-medium text-[#143A28] max-w-[180px] truncate">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
