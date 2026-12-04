import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, LogIn } from 'lucide-react';

interface WelcomeScreenProps {
  onGetStarted: () => void;
  onSkipIntro: () => void;
  onGoogleSignIn: () => Promise<void>;
  isSignedIn: boolean;
  signingIn: boolean;
}

const PARTICLES = [
  { id: 1, x: '10%', y: '18%', size: 4, color: 'bg-cyan-400/75', delay: 0.15, duration: 7.5 },
  { id: 2, x: '22%', y: '76%', size: 3, color: 'bg-blue-400/75', delay: 0.35, duration: 9 },
  { id: 3, x: '34%', y: '28%', size: 3, color: 'bg-violet-400/75', delay: 0.5, duration: 8.2 },
  { id: 4, x: '48%', y: '14%', size: 5, color: 'bg-blue-300/70', delay: 0.25, duration: 8.5 },
  { id: 5, x: '66%', y: '22%', size: 3, color: 'bg-cyan-300/75', delay: 0.65, duration: 7.8 },
  { id: 6, x: '78%', y: '68%', size: 4, color: 'bg-violet-400/75', delay: 0.4, duration: 9.5 },
  { id: 7, x: '88%', y: '30%', size: 4, color: 'bg-blue-400/75', delay: 0.55, duration: 8 },
  { id: 8, x: '16%', y: '50%', size: 3, color: 'bg-violet-300/70', delay: 0.7, duration: 10 },
  { id: 9, x: '58%', y: '82%', size: 3, color: 'bg-cyan-400/70', delay: 0.3, duration: 8.8 },
  { id: 10, x: '86%', y: '80%', size: 3, color: 'bg-blue-300/70', delay: 0.8, duration: 7.2 },
];

export function WelcomeScreen({
  onGetStarted,
  onSkipIntro,
  onGoogleSignIn,
  isSignedIn,
  signingIn,
}: WelcomeScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const [exiting, setExiting] = useState(false);

  const d = (seconds: number) => (prefersReducedMotion ? 0 : seconds);

  const handleTriggerStart = () => {
    if (exiting) return;
    if (prefersReducedMotion) {
      onGetStarted();
      return;
    }
    setExiting(true);
    window.setTimeout(() => {
      onGetStarted();
    }, 420);
  };

  return (
    <motion.main
      initial={prefersReducedMotion ? false : { opacity: 1 }}
      animate={exiting ? { opacity: 0, scale: 0.985 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-screen w-full overflow-hidden bg-transparent text-slate-100 flex flex-col justify-between"
    >
      {/* 0-1s: Atmospheric depth veil over continuous background */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: d(0.95), ease: 'easeOut' }}
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
      >
        {!imgFailed && (
          <img
            src="/src/assets/images/welcome_horizon_field_1796360336118.jpg"
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover opacity-15"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#03050B]/55 via-transparent to-[#03050B]/70" />

        {/* Ambient electric blue, cyan & violet radial lights */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85 }}
          animate={
            prefersReducedMotion
              ? { opacity: 0.45, scale: 1 }
              : { opacity: [0.28, 0.52, 0.28], scale: [0.96, 1.05, 0.96] }
          }
          transition={{
            duration: 8,
            delay: d(0.2),
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(92vw,760px)] h-[min(92vw,520px)] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.28)_0%,rgba(124,58,237,0.18)_45%,transparent_72%)] blur-3xl"
        />
      </motion.div>

      {/* 0-1s: Glowing floating background particles */}
      {!prefersReducedMotion && (
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {PARTICLES.map((p) => (
            <motion.span
              key={p.id}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{
                opacity: [0, 0.75, 0.25, 0.75],
                scale: [0.8, 1.15, 0.9, 1.15],
                y: [-8, 10, -8],
              }}
              transition={{
                duration: p.duration,
                delay: p.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{ left: p.x, top: p.y, width: p.size, height: p.size }}
              className={`absolute rounded-full ${p.color} shadow-[0_0_10px_rgba(56,189,248,0.65)]`}
            />
          ))}
        </div>
      )}

      {/* Top Navigation Bar (Skip Intro always accessible) */}
      <header className="relative z-20 max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: d(0.6), delay: d(0.25) }}
          className="flex items-center gap-2.5"
        >
          <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" aria-hidden="true" />
          <span className="font-display text-sm font-semibold tracking-wide text-slate-200 whitespace-nowrap">
            CareerNova AI
          </span>
        </motion.div>

        <div className="flex items-center gap-3 sm:gap-4">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={signingIn}
              aria-label="Sign in with Google"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700/80 bg-slate-900/70 backdrop-blur-md text-xs font-medium text-slate-200 hover:bg-slate-800/90 hover:border-blue-500/60 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              <span className="sm:hidden">{signingIn ? 'Signing in...' : 'Sign in'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSkipIntro}
            aria-label="Skip intro animation and go to onboarding"
            className="px-3.5 py-2 rounded-lg border border-slate-800/90 bg-slate-950/60 backdrop-blur-md text-xs sm:text-sm font-medium text-slate-300 hover:text-white hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Skip Intro
          </button>
        </div>
      </header>

      {/* Center Stage Cinematic Sequence */}
      <section className="relative z-10 max-w-4xl w-full mx-auto px-6 py-6 text-center flex flex-col items-center justify-center">
        {/* 1-2s: AI Core Activation — Futuristic Energy Sphere + Rotating Orbital Rings */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.65 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: d(0.9), delay: d(1.0), ease: [0.16, 1, 0.3, 1] }}
          className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center mb-7"
          aria-hidden="true"
        >
          {/* Outer Energy Pulse Wave */}
          {!prefersReducedMotion && (
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: [0.55, 0, 0], scale: [0.78, 1.38, 1.45] }}
              transition={{ duration: 2.8, delay: 1.25, repeat: Infinity, ease: 'easeOut' }}
              className="absolute inset-2 rounded-full border border-cyan-400/50"
            />
          )}

          {/* Outer Orbital Ring (Slow clockwise rotation) */}
          <motion.div
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 rounded-full border border-blue-400/35 shadow-[0_0_24px_rgba(59,130,246,0.2)]"
          >
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.95)]" />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.9)]" />
          </motion.div>

          {/* Tilted Inner Orbital Ring (Counter-rotation) */}
          <motion.div
            animate={prefersReducedMotion ? undefined : { rotate: -360 }}
            transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-4 rounded-full border border-violet-400/45 border-dashed"
          >
            <span className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.95)]" />
          </motion.div>

          {/* Glassmorphic Containment Shell */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-cyan-300/35 bg-slate-950/50 backdrop-blur-md flex items-center justify-center shadow-[0_0_45px_rgba(59,130,246,0.45),inset_0_0_24px_rgba(139,92,246,0.35)]">
            {/* Rotating Plasma Core */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : { rotate: 360, scale: [0.95, 1.05, 0.95] }
              }
              transition={{
                rotate: { duration: 10, repeat: Infinity, ease: 'linear' },
                scale: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[conic-gradient(from_0deg,rgba(34,211,238,0.95),rgba(59,130,246,0.95),rgba(139,92,246,0.95),rgba(34,211,238,0.95))] blur-[1px] opacity-90 flex items-center justify-center"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[radial-gradient(circle,rgba(224,242,254,0.95)_0%,rgba(56,189,248,0.8)_45%,rgba(79,70,229,0.6)_100%)] shadow-[0_0_24px_rgba(56,189,248,0.9)]" />
            </motion.div>
          </div>
        </motion.div>

        {/* 2-3s: Logo Reveal */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: d(0.8), delay: d(2.0), ease: [0.16, 1, 0.3, 1] }}
          className="mb-4"
        >
          <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_0_18px_rgba(59,130,246,0.65)]">
            CareerNova{' '}
            <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
              AI
            </span>
          </span>
        </motion.div>

        {/* 3-4s: Brand Message */}
        <motion.h1
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: d(0.75), delay: d(3.0), ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.14] [text-wrap:balance] max-w-3xl"
        >
          Your Future. Your Skills.{' '}
          <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
            Your Journey.
          </span>
        </motion.h1>

        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: d(0.7), delay: d(3.4), ease: [0.16, 1, 0.3, 1] }}
          className="mt-4 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed"
        >
          Discover your potential. Build your future.
        </motion.p>

        {/* 4-5s: Glowing Animated GET STARTED CTA */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: d(0.7), delay: d(4.1), ease: [0.16, 1, 0.3, 1] }}
          className="mt-9"
        >
          <div className="relative inline-flex rounded-xl p-[1.5px] overflow-hidden group">
            {/* Animated neon border sweep */}
            {!prefersReducedMotion && (
              <motion.span
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-[-100%] bg-[conic-gradient(from_0deg,transparent_0deg,rgba(34,211,238,0.95)_90deg,rgba(139,92,246,0.95)_180deg,transparent_270deg)]"
              />
            )}
            <motion.button
              type="button"
              onClick={handleTriggerStart}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              aria-label="Get Started with CareerNova AI Onboarding"
              className="relative inline-flex items-center gap-2.5 px-8 py-3.5 rounded-[11px] bg-gradient-to-r from-[#0B1633] via-[#12224E] to-[#1D1B4B] hover:from-blue-600 hover:via-indigo-600 hover:to-violet-600 text-white font-display font-semibold text-sm tracking-wide shadow-[0_0_28px_rgba(59,130,246,0.35)] group-hover:shadow-[0_0_38px_rgba(56,189,248,0.6)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>GET STARTED</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </motion.button>
          </div>
        </motion.div>
      </section>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
        <span>Your Personal AI Career Operating System</span>
        <span>Accessible · Privacy-first</span>
      </footer>
    </motion.main>
  );
}
