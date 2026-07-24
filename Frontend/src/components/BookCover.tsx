/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface BookCoverProps {
  title: string;
  author: string;
  genre: string;
  coverColor: string; // e.g. "from-amber-700 to-amber-950"
  designType: 'classic' | 'minimal' | 'modern' | 'geometric' | 'academic';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'full';
  loadingState?: boolean;
  coverImage?: string;
}

export default function BookCover({
  title,
  author,
  genre,
  coverColor,
  designType,
  size = 'md',
  loadingState = false,
  coverImage,
}: BookCoverProps) {
  if (loadingState) {
    return (
      <div
        className={`animate-pulse bg-[#EAE3D5] rounded-xl flex items-center justify-center border border-[#DCD3C1] ${
          size === 'xs' ? 'w-14 h-20' : size === 'sm' ? 'w-24 h-36' : size === 'md' ? 'w-32 h-48' : size === 'full' ? 'w-full h-full' : 'w-48 h-72'
        }`}
      >
        <div className="w-8 h-8 rounded-full border-2 border-t-[#C85A32] border-[#EAE3D5] animate-spin" />
      </div>
    );
  }

  // Dimension mapping
  const dimensions = {
    xs: { container: 'w-14 h-20 text-[6px]', title: 'text-[6px] leading-[7px] font-bold line-clamp-2', author: 'text-[4px] opacity-75 truncate', genre: 'hidden', spacing: 'p-1 py-1.5' },
    sm: { container: 'w-24 h-36 text-[10px] rounded-lg', title: 'text-[9px] leading-tight font-bold line-clamp-2', author: 'text-[7px] opacity-80 mt-1 truncate', genre: 'text-[6px] tracking-widest', spacing: 'p-2 py-3' },
    md: { container: 'w-32 h-48 text-xs rounded-xl', title: 'text-xs md:text-sm font-bold leading-tight line-clamp-3', author: 'text-[10px] opacity-80 mt-1.5 truncate', genre: 'text-[8px] tracking-widest font-mono uppercase', spacing: 'p-3 py-4' },
    lg: { container: 'w-48 h-72 text-sm rounded-2xl', title: 'text-lg font-extrabold leading-snug line-clamp-4 tracking-tight', author: 'text-xs opacity-90 mt-2 font-medium', genre: 'text-[9px] tracking-widest font-mono uppercase bg-black/10 px-1.5 py-0.5 rounded', spacing: 'p-6 py-8' },
    full: { container: 'w-full h-full text-xs rounded-none', title: 'text-xs sm:text-sm md:text-base lg:text-lg font-extrabold leading-snug line-clamp-4 tracking-tight', author: 'text-[9px] sm:text-[10px] md:text-xs opacity-90 mt-1.5 md:mt-2 font-medium truncate', genre: 'text-[7px] sm:text-[8px] md:text-[9px] tracking-widest font-mono uppercase bg-black/10 px-1.5 py-0.5 rounded', spacing: 'p-3 py-4 md:p-5 md:py-6' },
  };

  const dim = dimensions[size];

  // Pick cover gradient classes
  const gradientClass = `bg-gradient-to-br ${coverColor || 'from-stone-800 to-stone-950'}`;

  // Design elements depending on types
  const renderDesignElements = () => {
    switch (designType) {
      case 'classic':
        return (
          <div className="absolute inset-1.5 border border-amber-400/30 rounded pointer-events-none flex flex-col justify-between p-1.5">
            <div className="border-t border-b border-amber-400/30 py-0.5 text-center">
              <div className="w-1.5 h-1.5 bg-amber-400/50 mx-auto rotate-45 mb-0.5" />
            </div>
            <div className="border-t border-b border-amber-400/30 py-0.5 text-center">
              <div className="w-1.5 h-1.5 bg-amber-400/50 mx-auto rotate-45 mt-0.5" />
            </div>
          </div>
        );
      case 'geometric':
        return (
          <div className="absolute inset-0 overflow-hidden opacity-15 pointer-events-none">
            <div className="absolute -right-10 -bottom-10 w-32 h-32 rounded-full border-[8px] border-white" />
            <div className="absolute -left-4 top-12 w-20 h-20 rotate-45 border-[4px] border-white" />
            <div className="absolute right-6 top-4 w-12 h-12 rotate-12 border-[2px] border-white" />
          </div>
        );
      case 'academic':
        return (
          <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
            {/* Academic-styled crest logo using SVG */}
            <svg
              className="w-1/2 h-1/2 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9s2.015-9 4.5-9m0 0a9.003 9.003 0 018.716 3.747M12 3a9.003 9.003 0 00-8.716 3.747"
              />
            </svg>
          </div>
        );
      case 'modern':
        return (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {/* Beautiful diagonal color band */}
            <div className="absolute -top-12 -left-12 w-24 h-48 bg-white/5 rotate-45" />
            <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-black/10 rounded-full" />
          </div>
        );
      case 'minimal':
      default:
        return (
          <div className="absolute bottom-4 left-4 w-2 h-2 rounded-full bg-white/40 pointer-events-none" />
        );
    }
  };

  return (
    <div
      className={`relative select-none ${gradientClass} ${dim.container} text-white shadow-lg overflow-hidden flex flex-col justify-between border-l-[3px] border-black/30 transition-all duration-300 hover:brightness-105 active:scale-98`}
      style={{
        boxShadow: '3px 6px 16px rgba(0, 0, 0, 0.35), inset 1px 1px 2px rgba(255, 255, 255, 0.15)',
        ...(coverImage ? { backgroundImage: `url(${coverImage})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {})
      }}
    >
      {coverImage && (
        <div className="absolute inset-0 bg-black/50 pointer-events-none z-0" />
      )}
      {/* 3D Spine Simulation highlights */}
      <div className="absolute top-0 bottom-0 left-0 w-[4px] bg-gradient-to-r from-black/40 via-transparent to-transparent pointer-events-none z-1" />
      <div className="absolute top-0 bottom-0 left-[4px] w-[1px] bg-white/10 pointer-events-none z-1" />
      <div className="absolute top-0 bottom-0 right-0 w-[2px] bg-black/10 pointer-events-none z-1" />

      {/* Pages edge effect on top/bottom */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-white/5 pointer-events-none z-1" />
      <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-black/20 pointer-events-none z-1" />

      {/* Dynamic graphic decorations depending on genre or designType */}
      {!coverImage && renderDesignElements()}

      {/* Book Cover Text Content Container */}
      <div className={`relative z-10 flex flex-col h-full justify-between ${dim.spacing}`}>
        {/* Top Section: Genre / Subtitle */}
        <div className="text-[7px] tracking-wider opacity-60 font-semibold truncate uppercase">
          {genre}
        </div>

        {/* Center/Main Section: Title & Author */}
        <div className="flex-1 flex flex-col justify-center my-1">
          <h3
            className={`${dim.title} font-serif`}
            style={{
              fontFamily: designType === 'classic' || designType === 'academic' ? 'Georgia, serif' : 'system-ui, sans-serif',
              textShadow: '0 1px 2px rgba(0, 0, 0, 0.4)',
            }}
          >
            {title}
          </h3>
          <p className={`${dim.author} font-sans tracking-wide italic`}>
            {author}
          </p>
        </div>

        {/* Bottom Section: Branding / Accent */}
        {size !== 'xs' && (
          <div className="flex items-center justify-between mt-auto pt-1 border-t border-white/10">
            <span className="text-[6px] tracking-widest uppercase opacity-50 font-mono">
              LUMINA PRESS
            </span>
            {designType === 'academic' && (
              <span className="text-[6px] px-1 py-0.2 bg-amber-400 text-stone-900 rounded-sm font-bold">
                I
              </span>
            )}
            {designType === 'classic' && (
              <span className="text-[6px] text-amber-300">★</span>
            )}
            {designType === 'modern' && (
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
