import * as React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Modal({ isOpen, onClose, title, children, size = 'md' }: ModalProps) {
  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-[#101B3A]/60 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div
        className={`relative z-10 w-full bg-white rounded-xl shadow-[0_16px_40px_-18px_rgba(16,27,58,.38)] border border-[#E1E6F5] my-8 ${sizes[size]} animate-slide-up`}
      >
        {title && (
          <div className="px-6 py-4 border-b border-[#E1E6F5] flex items-center justify-between">
            <h3 className="text-lg font-semibold text-[#142044]">{title}</h3>
            <button
              onClick={onClose}
              className="text-[#94A3BD] hover:text-[#68799E] transition-colors"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
