import React from 'react';

export default function LoadingSpinner({ size = 'md', text = '' }) {
  const sizes = { sm: 'w-5 h-5', md: 'w-8 h-8', lg: 'w-12 h-12' };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <div className={`${sizes[size]} relative`}>
        <div className="absolute inset-0 rounded-full border-2 border-fw-green/20"></div>
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-fw-green animate-spin"></div>
      </div>
      {text && <p className="text-fw-text-subtle text-sm font-mono">{text}</p>}
    </div>
  );
}
