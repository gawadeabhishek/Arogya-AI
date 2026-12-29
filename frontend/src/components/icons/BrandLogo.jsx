import React from 'react';

export function BrandLogo({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-label="ArogyaAI"
    >
      <rect width="32" height="32" rx="8" fill="#0F6B5E" />
      <path
        d="M16 7.5V24.5M7.5 16H24.5"
        stroke="white"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeOpacity="0.28"
      />
      <path
        d="M8.5 17H12.2L14.2 12.2L17.4 20.2L19.6 15.2H23.5"
        stroke="white"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
