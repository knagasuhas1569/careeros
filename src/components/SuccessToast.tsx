import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { TRANSITION_EASE } from './MotionPrimitives';

interface SuccessCheckmarkProps {
  size?: number;
  className?: string;
}

export function SuccessCheckmark({ size = 32, className = '' }: SuccessCheckmarkProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { scale: 0.72, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.28, ease: TRANSITION_EASE }}
      style={{ width: size, height: size }}
      className={`relative rounded-full bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-400/50 shadow-[0_0_20px_rgba(16,185,129,0.35)] flex items-center justify-center shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-1/2 h-1/2 text-emerald-400"
        stroke="currentColor"
        strokeWidth={2.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <motion.path
          d="M5 13l4 4L19 7"
          initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.36, delay: 0.08, ease: TRANSITION_EASE }}
        />
      </svg>
    </motion.div>
  );
}

export interface SuccessToastPayload {
  id: number;
  message: string;
}

interface SuccessToastProps {
  toast: SuccessToastPayload | null;
  onDismiss: () => void;
}

export function SuccessToast({ toast, onDismiss }: SuccessToastProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="fixed bottom-5 right-5 z-50 pointer-events-none max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.25, ease: TRANSITION_EASE }}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-emerald-500/35 dark:border-cyan-400/35 bg-white/95 dark:bg-[#081022]/95 backdrop-blur-md px-4 py-3 shadow-[0_14px_38px_rgba(6,182,212,0.18)]"
          >
            <SuccessCheckmark size={30} />
            <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 pr-2">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface SuccessContextValue {
  showSuccess: (message: string) => void;
}

const SuccessContext = createContext<SuccessContextValue>({
  showSuccess: () => {},
});

export function SuccessProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<SuccessToastPayload | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showSuccess = useCallback((message: string) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    setToast({ id: Date.now(), message });
    timerRef.current = window.setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <SuccessContext.Provider value={{ showSuccess }}>
      {children}
      <SuccessToast toast={toast} onDismiss={dismiss} />
    </SuccessContext.Provider>
  );
}

export function useSuccessToast() {
  return useContext(SuccessContext);
}
