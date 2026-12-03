import React from 'react';

interface TabungKuEmblemProps {
  size?: 'lg' | 'md';
  animated?: boolean;
}

export const TabungKuEmblem: React.FC<TabungKuEmblemProps> = ({
  size = 'lg',
  animated = true,
}) => {
  const boxCls = size === 'lg' ? 'w-24 h-24 rounded-3xl' : 'w-14 h-14 rounded-2xl';
  const svgCls = size === 'lg' ? 'w-14 h-14' : 'w-9 h-9';
  const arcCls = animated ? 'coin-arc-stroke' : '';
  const pathCls = animated ? 'leaf-stroke' : '';

  return (
    <div
      className={`${boxCls} emblem-tile border border-primary/25 flex items-center justify-center`}
    >
      <svg className={svgCls} viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <circle
          className={arcCls}
          cx="60"
          cy="60"
          r="42"
          stroke="#B6C6A9"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeDasharray={animated ? undefined : '224 40'}
          transform="rotate(-35 60 60)"
        />
        <path
          className={pathCls}
          d="M58 84V52"
          stroke="#F4F6F0"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          className={pathCls}
          d="M58 60C58 41 72 29 88 28C88 46 76 60 58 60Z"
          fill="#B6C6A9"
          fillOpacity="0.24"
          stroke="#F4F6F0"
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <path
          className={pathCls}
          d="M58 67C58 53 46 44 33 44C33 57 43 67 58 67Z"
          fill="#B6C6A9"
          fillOpacity="0.16"
          stroke="#B6C6A9"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

interface TabungKuWordmarkProps {
  className?: string;
}

export const TabungKuWordmark: React.FC<TabungKuWordmarkProps> = ({
  className = 'font-headline text-[32px] leading-[38px] text-on-surface tracking-tight',
}) => {
  return (
    <h1 className={className}>
      <span className="font-normal">Tabung</span>
      <span className="font-bold relative inline-block">
        Ku
        <svg
          className="w-3.5 h-3.5 absolute -top-1 -right-2 pointer-events-none"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path d="M3 16C3 9 9 4 17 4C17 11 11 16 3 16Z" fill="#B6C6A9" />
        </svg>
      </span>
    </h1>
  );
};
