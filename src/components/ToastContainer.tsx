import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { Toast, ToastType } from '../hooks/useToast';

interface ToastContainerProps {
  toasts: Toast[];
  onRemove: (id: string) => void;
}

const TOAST_CONFIG: Record<ToastType, { icon: React.ReactElement; bar: string; border: string }> = {
  success: { icon: <CheckCircle size={14} className="text-green-400" />, bar: 'bg-green-400', border: 'border-green-400/20' },
  error:   { icon: <AlertCircle size={14} className="text-red-400" />,   bar: 'bg-red-400',   border: 'border-red-400/20' },
  warning: { icon: <AlertCircle size={14} className="text-amber-400" />, bar: 'bg-amber-400', border: 'border-amber-400/20' },
  info:    { icon: <Info size={14} className="text-blue-400" />,         bar: 'bg-blue-400',  border: 'border-blue-400/20' },
};

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 items-end">
      {toasts.map(toast => {
        const cfg = TOAST_CONFIG[toast.type];
        return (
          <div
            key={toast.id}
            className={`flex items-center gap-3 bg-vault-panel border ${cfg.border} rounded-xl shadow-2xl px-4 py-3 text-sm text-gray-200 min-w-[240px] max-w-xs animate-slide-up overflow-hidden relative`}
          >
            <div className={`absolute left-0 top-0 bottom-0 w-0.5 ${cfg.bar}`} />
            {cfg.icon}
            <span className="flex-1 text-xs leading-snug">{toast.message}</span>
            <button onClick={() => onRemove(toast.id)} className="text-gray-600 hover:text-gray-300 flex-shrink-0 transition-colors">
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
