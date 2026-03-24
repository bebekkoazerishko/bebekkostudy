import React from 'react';

export default function PixelCat({ size = 32, color = '#EC4899', mood = 'happy' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill={color} style={{ imageRendering: 'pixelated', display: 'inline-block' }}>
      {/* Ears */}
      <rect x="2" y="2" width="3" height="4" />
      <rect x="11" y="2" width="3" height="4" />
      {/* Head */}
      <rect x="1" y="6" width="14" height="9" />
      {/* Outer Eyes (White) */}
      <rect x="3" y="8" width="3" height="3" fill="#FFFFFF" />
      <rect x="10" y="8" width="3" height="3" fill="#FFFFFF" />
      {/* Pupils */}
      {mood === 'happy' ? (
        <>
          <rect x="4" y="9" width="1" height="2" fill="#0F172A" />
          <rect x="11" y="9" width="1" height="2" fill="#0F172A" />
        </>
      ) : (
        <>
          <rect x="4" y="9" width="2" height="1" fill="#0F172A" />
          <rect x="10" y="9" width="2" height="1" fill="#0F172A" />
        </>
      )}
      {/* Nose */}
      <rect x="7" y="11" width="2" height="1" fill="#FCE7F3" />
      {/* Mouth */}
      <rect x="6" y="12" width="1" height="1" fill="#0F172A" />
      <rect x="9" y="12" width="1" height="1" fill="#0F172A" />
      <rect x="7" y="13" width="2" height="1" fill="#0F172A" />
      {/* Kawaii Blush Cheeks */}
      <rect x="2" y="11" width="2" height="1" fill="#F43F5E" opacity="0.7" />
      <rect x="12" y="11" width="2" height="1" fill="#F43F5E" opacity="0.7" />
    </svg>
  );
}
