import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X, XCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTadkaStore } from '../../context/TadkaStoreContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useTadkaStore();

  const iconMap = {
    success: <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />,
    info: <Info className="h-5 w-5 text-amber-500 shrink-0" />,
    warning: <AlertTriangle className="h-5 w-5 text-orange-500 shrink-0" />,
    error: <XCircle className="h-5 w-5 text-rose-500 shrink-0" />,
  };

  return (
    <div className="fixed bottom-4 right-4 z-[90] flex max-w-sm flex-col gap-2.5 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-stone-200/80 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-md"
          >
            {iconMap[toast.variant]}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-charcoal-950">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-stone-500">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

