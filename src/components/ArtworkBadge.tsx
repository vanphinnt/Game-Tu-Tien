import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ASSETS } from '../data/gameData';
import type { Gender, LocationDef } from '../types/game';

interface ImgProps {
  src?: string;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}

export const ResilientImage: React.FC<ImgProps> = ({ src, alt, className = '', fallback }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <>{fallback}</>;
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

export const CultivatorPortrait: React.FC<{
  gender: Gender;
  name: string;
  className?: string;
}> = ({ gender, name, className = '' }) => {
  const src = gender === 'Nữ' ? ASSETS.femalePortrait : ASSETS.malePortrait;
  return (
    <ResilientImage
      src={src}
      alt={`Chân dung ${name}`}
      className={`object-cover object-top ${className}`}
      fallback={
        <div
          className={`flex flex-col items-center justify-center bg-gradient-to-b from-[#29211a] via-[#181511] to-[#0c0b09] text-[#d4a853] ${className}`}
        >
          <Sparkles className="h-8 w-8 opacity-75" />
          <span className="mt-2 font-display text-sm text-[#ede4d3]">{name}</span>
        </div>
      }
    />
  );
};

export const LocationVisual: React.FC<{ location: LocationDef; className?: string }> = ({
  location,
  className = '',
}) => {
  const fallback = (
    <div
      className={`relative flex items-end overflow-hidden ${className}`}
      aria-label={location.name}
      style={{
        background: `radial-gradient(circle at 72% 28%, ${location.accentColor}2e 0%, rgba(24,21,17,0.92) 55%, #0c0b09 100%)`,
      }}
    >
      <svg
        viewBox="0 0 400 220"
        className="absolute inset-0 h-full w-full opacity-25"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path
          d="M0 170 Q65 95 130 140 T260 110 T400 145 L400 220 L0 220 Z"
          fill="#29211a"
        />
        <path
          d="M0 190 Q95 125 180 165 T340 130 T400 170 L400 220 L0 220 Z"
          fill="#14110e"
        />
        <circle cx="300" cy="56" r="24" fill={location.accentColor} opacity="0.4" />
        <circle cx="300" cy="56" r="36" fill="none" stroke={location.accentColor} strokeWidth="0.8" opacity="0.3" />
      </svg>
    </div>
  );

  return (
    <ResilientImage
      src={location.image}
      alt={location.name}
      className={`object-cover ${className}`}
      fallback={fallback}
    />
  );
};
