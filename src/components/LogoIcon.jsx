import React from 'react';

export const LogoIcon = ({ size = 24 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width={size} height={size} style={{ flexShrink: 0 }}>
    <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#3b82f6" />
      <stop offset="100%" stopColor="#7c3aed" />
    </linearGradient>
    <path d="M20 20 h25 a 30 30 0 0 1 0 60 h-25 z" fill="none" stroke="url(#logoGrad)" strokeWidth="10" strokeLinejoin="round" />
    <circle cx="45" cy="50" r="18" fill="none" stroke="url(#logoGrad)" strokeWidth="4" />
    <path d="M45 50 l 0 -10 m 0 10 l 8 4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    <path d="M15 70 l 15 -15 l 10 10 l 35 -35" fill="none" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
