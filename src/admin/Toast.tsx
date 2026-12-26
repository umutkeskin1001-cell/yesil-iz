import { useEffect, useRef } from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

export interface ToastData {
  id: number;
  kind: 'success' | 'error' | 'info';
  message: string;
}

interface ToastProps {
  toast: ToastData | null;
  onClose: () => void;
}

export function Toast({ toast, onClose }: ToastProps) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => closeRef.current(), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  const Icon = toast.kind === 'success' ? CircleCheck : toast.kind === 'error' ? CircleAlert : Info;

  return (
    <div
      className={`toast toast--${toast.kind}`}
      role={toast.kind === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <Icon size={19} strokeWidth={2.2} aria-hidden="true" />
      <span className="toast__message">{toast.message}</span>
      <button type="button" className="toast__close" onClick={onClose} aria-label="Bildirimi kapat">
        <X size={15} />
      </button>
    </div>
  );
}
