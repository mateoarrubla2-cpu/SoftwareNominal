import * as React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export function Input({ label, error, leftIcon, className = '', ...props }: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-[#142044] mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-3 top-3.5 text-[#94A3BD] w-4 h-4">
            {leftIcon}
          </span>
        )}
        <input
          {...props}
          className={`block w-full pl-10 pr-4 py-2.5 text-sm bg-white border rounded-md text-[#142044] placeholder-[#94A3BD] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#3425F5] focus:border-[#18B99B] ${
            error ? 'border-[#F45CA5] focus:ring-[#F45CA5] focus:border-[#F45CA5]' : 'border-[#E1E6F5]'
          } ${className}`}
        />
      </div>
      {error && <p className="mt-1 text-xs text-[#D93B87]">{error}</p>}
    </div>
  );
}
