import React from 'react';
import { cx } from '@/utils/cx';

export function LogoIcon({ size = 24, className }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cx('shrink-0 text-accent-600', className)}
      aria-hidden="true"
    >
      <path
        d="M22 20h23a30 30 0 0 1 0 60H22z"
        fill="none"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinejoin="round"
      />
      <circle cx="45" cy="50" r="16" fill="none" stroke="currentColor" strokeWidth="5" opacity="0.45" />
      <path
        d="M45 41v9l7 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 74l14-14 10 9 34-34"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.9"
      />
    </svg>
  );
}
