import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { Loader2 } from 'lucide-react';

export const TRANSITION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const TIMING = {
  pageEnter: 0.32,
  pageExit: 0.18,
  card: 0.28,
  hover: 0.18,
  modal: 0.24,
  section: 0.32,
  stagger: 0.075, // 75ms stagger between consecutive cards (60-100ms range)
} as const;

/**
 * Tracks which view/section keys have already played their staggered card entrance,
 * preventing repetitive replay when navigating back to already-visited sections.
 */
interface VisitedContextValue {
  hasVisited: (key: string) => boolean;
  markVisited: (key: string) => void;
  resetVisited: () => void;
}

const VisitedContext = createContext<VisitedContextValue | null>(null);

export function VisitedAnimationProvider({ children }: { children: ReactNode }) {
  const visitedRef = useRef<Set<string>>(new Set());

  const hasVisited = useCallback((key: string) => visitedRef.current.has(key), []);
  const markVisited = useCallback((key: string) => {
    visitedRef.current.add(key);
  }, []);
  const resetVisited = useCallback(() => {
    visitedRef.current.clear();
  }, []);

  const value = useMemo(
    () => ({ hasVisited, markVisited, resetVisited }),
    [hasVisited, markVisited, resetVisited],
  );

  return <VisitedContext.Provider value={value}>{children}</VisitedContext.Provider>;
}

export function useVisitedSection(sectionKey?: string) {
  const ctx = useContext(VisitedContext);
  const initialVisitedRef = useRef<boolean | null>(null);

  if (initialVisitedRef.current === null) {
    initialVisitedRef.current = Boolean(sectionKey && ctx?.hasVisited(sectionKey));
  }

  useEffect(() => {
    if (sectionKey && ctx) {
      ctx.markVisited(sectionKey);
    }
  }, [sectionKey, ctx]);

  return initialVisitedRef.current;
}

export type AnimatedButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'violet';
export type AnimatedButtonSize = 'xs' | 'sm' | 'md';

interface AnimatedButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onAnimationStart' | 'onDragStart' | 'onDragEnd' | 'onDrag'> {
  variant?: AnimatedButtonVariant;
  size?: AnimatedButtonSize;
  loading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<AnimatedButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 hover:from-blue-500 hover:via-blue-600 hover:to-violet-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.22)] hover:shadow-[0_0_24px_rgba(59,130,246,0.42)] border border-blue-500/30',
  violet:
    'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-blue-600 text-white shadow-[0_4px_16px_rgba(124,58,237,0.22)] hover:shadow-[0_0_24px_rgba(139,92,246,0.42)] border border-violet-400/30',
  secondary:
    'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white shadow-sm hover:shadow-[0_0_18px_rgba(59,130,246,0.2)]',
  outline:
    'border border-slate-300 dark:border-slate-700/90 bg-white/70 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200 hover:border-blue-500/60 dark:hover:border-cyan-400/50 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:shadow-[0_0_16px_rgba(56,189,248,0.16)]',
  ghost:
    'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/70',
  danger:
    'border border-rose-300 dark:border-rose-800/90 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-500/60 hover:shadow-[0_0_16px_rgba(244,63,94,0.18)]',
};

const SIZE_CLASSES: Record<AnimatedButtonSize, string> = {
  xs: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  sm: 'px-4 py-2 text-xs sm:text-sm rounded-lg gap-2',
  md: 'px-5 py-2.5 text-sm rounded-xl gap-2',
};

export function AnimatedButton({
  variant = 'primary',
  size = 'sm',
  loading = false,
  loadingText,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: AnimatedButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const isDisabled = Boolean(disabled || loading);

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileHover={isDisabled || prefersReducedMotion ? undefined : { scale: 1.03 }}
      whileTap={isDisabled || prefersReducedMotion ? undefined : { scale: 0.97 }}
      transition={{ duration: TIMING.hover, ease: TRANSITION_EASE }}
      className={`group inline-flex items-center justify-center font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed disabled:shadow-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...(rest as HTMLMotionProps<'button'>)}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && (
          <span className="inline-flex shrink-0 transition-transform duration-200 group-hover:scale-110">
            {leftIcon}
          </span>
        )
      )}
      <span>{loading && loadingText ? loadingText : children}</span>
      {!loading && rightIcon && (
        <span className="inline-flex shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
          {rightIcon}
        </span>
      )}
    </motion.button>
  );
}

interface AnimatedCardProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  active?: boolean;
}

export function AnimatedCard({
  children,
  className = '',
  interactive = true,
  active = false,
  ...rest
}: AnimatedCardProps) {
  const prefersReducedMotion = useReducedMotion();

  const surfaceClasses = active
    ? 'border-blue-500/75 dark:border-cyan-400/65 shadow-[0_0_28px_rgba(59,130,246,0.16)]'
    : 'border-slate-200 dark:border-slate-800/85 hover:border-blue-500/45 dark:hover:border-cyan-400/40 hover:shadow-[0_12px_32px_rgba(37,99,235,0.12)]';

  return (
    <motion.div
      whileHover={!interactive || prefersReducedMotion ? undefined : { y: -3 }}
      transition={{ duration: TIMING.hover, ease: TRANSITION_EASE }}
      className={`rounded-2xl border bg-white/90 dark:bg-slate-900/60 backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-200 ${surfaceClasses} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface StaggerContainerProps {
  children: ReactNode;
  className?: string;
  delayChildren?: number;
  stagger?: number;
  /** Optional unique section identifier; prevents stagger replay on re-visit */
  sectionKey?: string;
}

export function StaggerContainer({
  children,
  className = '',
  delayChildren = 0.04,
  stagger = TIMING.stagger,
  sectionKey,
}: StaggerContainerProps) {
  const prefersReducedMotion = useReducedMotion();
  const alreadyVisited = useVisitedSection(sectionKey);

  if (prefersReducedMotion || alreadyVisited) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren,
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Backward-compatible alias
export const StaggerGroup = StaggerContainer;

interface StaggerItemProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className = '', ...rest }: StaggerItemProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12, scale: 0.97 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: TIMING.card, ease: TRANSITION_EASE },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
