import * as React from 'react';
import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      'bg-[#3425F5] text-white hover:bg-[#2A1DD4] focus:ring-[#3425F5] shadow-[0_4px_14px_-4px_rgba(52,37,245,.4)]',
    secondary:
      'bg-white text-[#142044] border border-[#E1E6F5] hover:bg-[#F4F6FF] hover:border-[#C7CCE0] focus:ring-[#3425F5]',
    ghost:
      'text-[#68799E] hover:bg-[#EEF0FF] hover:text-[#3425F5] focus:ring-[#3425F5]',
    danger:
      'bg-[#FDE7F1] text-[#D93B87] hover:bg-[#F9C2DA] focus:ring-[#F45CA5]',
    success:
      'bg-[#E4F8F3] text-[#0E9B80] hover:bg-[#C9F5EA] focus:ring-[#18B99B]',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-lg',
    lg: 'px-6 py-3 text-base rounded-xl',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {isLoading && (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-[spin_1s_linear_infinite]" />
      )}
      {leftIcon && !isLoading && <span>{leftIcon}</span>}
      {props.children}
      {rightIcon && !isLoading && <span>{rightIcon}</span>}
    </button>
  );
}
