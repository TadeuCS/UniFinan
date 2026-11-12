import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { useDialog } from './useDialog';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const ModalContent: React.FC<Omit<ModalProps, 'isOpen'>> = ({ onClose, title, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Content */}
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-card shadow-xl overflow-hidden animate-scale-in border border-slate-200 dark:border-slate-800 focus:outline-none">
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="size-11 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="p-4 max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

// Renderizado em portal no body: nao fica preso a ancestrais com transform/will-change (ex.: gaveta do menu).
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return createPortal(<ModalContent onClose={onClose} title={title}>{children}</ModalContent>, document.body);
};
