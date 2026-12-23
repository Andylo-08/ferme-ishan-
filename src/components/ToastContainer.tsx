import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'error'
            ? 'bg-[#7F1D1D] text-white border-[#991B1B]'
            : toast.tone === 'success'
            ? 'bg-[#143D2B] text-white border-[#1F5C40]'
            : 'bg-[#141A16] text-white border-[#2B332E]';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-lg border text-sm shadow-lg transition-opacity duration-200 ${toneClasses}`}
          >
            <p className="leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="shrink-0 opacity-80 hover:opacity-100 p-0.5 focus-visible:outline-2 focus-visible:outline-white rounded"
              aria-label="Fermer la notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
