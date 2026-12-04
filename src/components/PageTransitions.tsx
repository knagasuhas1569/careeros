import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { TIMING, TRANSITION_EASE } from './MotionPrimitives';

export {
  AnimatedButton,
  AnimatedCard,
  StaggerContainer,
  StaggerGroup,
  StaggerItem,
  TIMING,
  TRANSITION_EASE,
  useVisitedSection,
  VisitedAnimationProvider,
} from './MotionPrimitives';

interface PageTransitionProps {
  pageKey: string;
  children: ReactNode;
  className?: string;
}

/**
 * Main workspace page transition:
 * Fades out current page with subtle upward motion, fades in new page with gentle scale.
 */
export function PageTransition({ pageKey, children, className = '' }: PageTransitionProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div key={pageKey} className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 14, scale: 0.988 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: TIMING.pageEnter, ease: TRANSITION_EASE },
      }}
      exit={{
        opacity: 0,
        y: -12,
        scale: 0.994,
        transition: { duration: TIMING.pageExit, ease: 'easeInOut' },
      }}
      className={`relative will-change-[transform,opacity] ${className}`}
    >
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.55, scaleX: 0.65 }}
        animate={{ opacity: 0, scaleX: 1 }}
        transition={{ duration: 0.45, ease: TRANSITION_EASE }}
        className="pointer-events-none absolute -top-2 inset-x-12 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent"
      />
      {children}
    </motion.div>
  );
}

interface SectionRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function SectionReveal({ children, className = '', delay = 0 }: SectionRevealProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: TIMING.section, delay, ease: TRANSITION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedProgressBarProps {
  percent: number;
  barClassName?: string;
  trackClassName?: string;
  label?: string;
}

export function AnimatedProgressBar({
  percent,
  barClassName = 'bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600',
  trackClassName = 'h-2 rounded-full bg-slate-100 dark:bg-slate-800/90 overflow-hidden',
  label,
}: AnimatedProgressBarProps) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));
  const scaleValue = clamped / 100;

  return (
    <div
      className={trackClassName}
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-valuenow={label ? clamped : undefined}
    >
      <motion.div
        initial={prefersReducedMotion ? { scaleX: scaleValue } : { scaleX: 0 }}
        animate={{ scaleX: scaleValue }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.45, ease: TRANSITION_EASE }
        }
        style={{ transformOrigin: 'left center' }}
        className={`h-full w-full rounded-full will-change-transform ${barClassName}`}
      />
    </div>
  );
}

interface ModalTransitionProps {
  open: boolean;
  onClose?: () => void;
  labelledBy?: string;
  ariaLabel?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function ModalTransition({
  open,
  onClose,
  labelledBy,
  ariaLabel,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalTransitionProps) {
  const prefersReducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => {
      panelRef.current?.focus();
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal-backdrop"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: TIMING.modal, ease: 'easeOut' }}
          onClick={(e) => {
            if (e.target === e.currentTarget && onClose) onClose();
          }}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          aria-label={ariaLabel}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            key="modal-panel"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: TIMING.modal, ease: TRANSITION_EASE }}
            className={`${maxWidthClass} w-full rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0B1224]/95 shadow-[0_24px_60px_rgba(2,6,23,0.55)] focus:outline-none`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface ValidationMessageProps {
  id?: string;
  message?: string | null;
  className?: string;
}

export function AnimatedAlert({ id, message, className = '' }: ValidationMessageProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      {message && (
        <motion.p
          key={message}
          id={id}
          role="alert"
          initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: TRANSITION_EASE }}
          className={className}
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
