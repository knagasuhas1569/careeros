import { motion, useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { TIMING, TRANSITION_EASE } from './MotionPrimitives';

interface LoadingOrbProps {
  message?: string;
  submessage?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const ORB_PARTICLES = [
  { id: 1, top: '8%', left: '16%', size: 4, delay: 0 },
  { id: 2, top: '20%', left: '84%', size: 3, delay: 0.5 },
  { id: 3, top: '76%', left: '14%', size: 3, delay: 1.0 },
  { id: 4, top: '82%', left: '80%', size: 4, delay: 0.3 },
  { id: 5, top: '48%', left: '4%', size: 3, delay: 0.7 },
  { id: 6, top: '46%', left: '94%', size: 3, delay: 1.2 },
];

export function LoadingOrb({
  message = 'Preparing your career journey...',
  submessage,
  size = 'lg',
  className = '',
}: LoadingOrbProps) {
  const prefersReducedMotion = useReducedMotion();
  const dimensions =
    size === 'sm' ? 'w-14 h-14' : size === 'md' ? 'w-20 h-20' : 'w-28 h-28';
  const coreSize =
    size === 'sm' ? 'w-7 h-7' : size === 'md' ? 'w-10 h-10' : 'w-14 h-14';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center gap-4 ${className}`}
    >
      <div className={`relative ${dimensions} flex items-center justify-center`} aria-hidden="true">
        {/* Ambient outer pulse */}
        {!prefersReducedMotion && (
          <motion.span
            animate={{ opacity: [0.45, 0, 0], scale: [0.85, 1.35, 1.4] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border border-cyan-400/45"
          />
        )}

        {/* Floating ambient particles */}
        {!prefersReducedMotion &&
          size !== 'sm' &&
          ORB_PARTICLES.map((p) => (
            <motion.span
              key={p.id}
              animate={{ opacity: [0.25, 0.9, 0.25], y: [-3, 3, -3] }}
              transition={{ duration: 2.4, delay: p.delay, repeat: Infinity, ease: 'easeInOut' }}
              style={{ top: p.top, left: p.left, width: p.size, height: p.size }}
              className="absolute rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.85)]"
            />
          ))}

        {/* Rotating blue ring */}
        <motion.div
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border-2 border-transparent border-t-cyan-400 border-r-blue-500/70 shadow-[0_0_18px_rgba(59,130,246,0.28)]"
        />

        {/* Counter-rotating violet ring */}
        <motion.div
          animate={prefersReducedMotion ? undefined : { rotate: -360 }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-2 rounded-full border border-dashed border-violet-400/70"
        />

        {/* Pulsing glowing core */}
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [0.94, 1.06, 0.94], opacity: [0.85, 1, 0.85] }
          }
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className={`${coreSize} rounded-full bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-600 shadow-[0_0_28px_rgba(56,189,248,0.6)] flex items-center justify-center`}
        >
          <Sparkles className="w-1/2 h-1/2 text-white" />
        </motion.div>
      </div>

      {message && (
        <div className="space-y-1">
          <p className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            {message}
          </p>
          {submessage && (
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
              {submessage}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface AILoadingIndicatorProps {
  text?: string;
  className?: string;
}

export function AILoadingIndicator({
  text = 'CareerNova AI is thinking...',
  className = '',
}: AILoadingIndicatorProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
      transition={{ duration: 0.2, ease: TRANSITION_EASE }}
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-3 rounded-2xl px-4 py-3 bg-slate-100/95 dark:bg-slate-800/85 border border-blue-500/25 dark:border-cyan-400/25 shadow-[0_0_20px_rgba(59,130,246,0.1)] text-xs text-slate-700 dark:text-slate-200 ${className}`}
    >
      <motion.span
        animate={prefersReducedMotion ? undefined : { scale: [1, 1.15, 1], opacity: [0.8, 1, 0.8] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.45)]"
        aria-hidden="true"
      >
        <Sparkles className="w-3.5 h-3.5 text-white" />
      </motion.span>

      <span className="font-medium">{text}</span>

      <span className="inline-flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            animate={
              prefersReducedMotion
                ? undefined
                : { opacity: [0.3, 1, 0.3], scale: [0.85, 1.2, 0.85] }
            }
            transition={{
              duration: 1.1,
              repeat: Infinity,
              delay: dot * 0.18,
              ease: 'easeInOut',
            }}
            className="w-1.5 h-1.5 rounded-full bg-cyan-500 dark:bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.75)]"
          />
        ))}
      </span>
    </motion.div>
  );
}

interface SkeletonLoaderProps {
  lines?: number;
  className?: string;
  showHeader?: boolean;
}

export function SkeletonLoader({
  lines = 3,
  className = '',
  showHeader = true,
}: SkeletonLoaderProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/55 p-6 space-y-4 overflow-hidden ${className}`}
    >
      {showHeader && (
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div
              className={`h-3 w-28 rounded bg-slate-200 dark:bg-slate-800 ${
                prefersReducedMotion ? '' : 'animate-pulse'
              }`}
            />
            <div
              className={`h-5 w-48 rounded bg-slate-200 dark:bg-slate-700/80 ${
                prefersReducedMotion ? '' : 'animate-pulse'
              }`}
            />
          </div>
          <div
            className={`h-8 w-24 rounded-lg bg-slate-200 dark:bg-slate-800 ${
              prefersReducedMotion ? '' : 'animate-pulse'
            }`}
          />
        </div>
      )}

      <div className="space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            style={{ width: `${idx === lines - 1 ? 68 : 100 - idx * 8}%` }}
            className={`h-3.5 rounded bg-slate-200/90 dark:bg-slate-800/90 ${
              prefersReducedMotion ? '' : 'animate-pulse'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: TIMING.card, ease: TRANSITION_EASE }}
      aria-busy="true"
      aria-label="Loading dashboard workspace"
      className="space-y-6"
    >
      <SkeletonLoader lines={2} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonLoader key={i} showHeader={false} lines={2} className="p-5" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <SkeletonLoader lines={4} />
          <SkeletonLoader lines={3} />
        </div>
        <div className="space-y-6">
          <SkeletonLoader lines={3} />
          <SkeletonLoader lines={3} />
        </div>
      </div>
    </motion.div>
  );
}
