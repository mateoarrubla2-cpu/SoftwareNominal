import * as React from 'react';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'slate';
  children: React.ReactNode;
}

export function Badge({ variant = 'slate', children, className = '', ...props }: BadgeProps) {
  const variants = {
    success: 'bg-[#E4F8F3] text-[#0E9B80] border-[#B5EDE1]',
    warning: 'bg-[#FFF8EB] text-[#B45309] border-[#F5E0B8]',
    danger: 'bg-[#FDE7F1] text-[#D93B87] border-[#F9C2DA]',
    info: 'bg-[#EEF0FF] text-[#3425F5] border-[#C7CCE0]',
    slate: 'bg-[#F4F6FF] text-[#142044] border-[#E1E6F5]',
  };

  return (
    <span
      {...props}
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
