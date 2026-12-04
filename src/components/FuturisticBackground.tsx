import { useEffect, useRef } from 'react';

interface FuturisticBackgroundProps {
  theme: 'dark' | 'light';
  forceDark?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  depth: number;
  baseAlpha: number;
  phase: number;
  pulseSpeed: number;
  color: string;
}

interface NeuralNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

interface SignalPulse {
  fromIdx: number;
  toIdx: number;
  progress: number;
  speed: number;
  color: string;
}

const DARK_COLORS = [
  '59, 130, 246', // Electric blue
  '34, 211, 238', // Cyan neon
  '139, 92, 246', // Violet
  '96, 165, 250', // Soft cobalt
];

const LIGHT_COLORS = [
  '37, 99, 235',
  '79, 70, 229',
  '14, 165, 233',
];

export function FuturisticBackground({ theme, forceDark = false }: FuturisticBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDark = forceDark || theme === 'dark';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let animationFrameId = 0;
    let resizeTimeout = 0;

    const palette = isDark ? DARK_COLORS : LIGHT_COLORS;

    let particles: Particle[] = [];
    let nodes: NeuralNode[] = [];
    let pulses: SignalPulse[] = [];

    const setupScene = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 768;
      const isTablet = width >= 768 && width < 1200;

      const particleCount = isMobile ? 65 : isTablet ? 110 : 165;
      const nodeCount = isMobile ? 20 : isTablet ? 32 : 44;
      const pulseCount = isMobile ? 6 : 12;

      particles = Array.from({ length: particleCount }, () => {
        const depth = 0.25 + Math.random() * 0.75;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22 * depth,
          vy: (Math.random() - 0.5) * 0.22 * depth - 0.04,
          radius: 0.7 + depth * 1.5,
          depth,
          baseAlpha: isDark ? 0.18 + depth * 0.42 : 0.1 + depth * 0.18,
          phase: Math.random() * Math.PI * 2,
          pulseSpeed: 0.008 + Math.random() * 0.015,
          color: palette[Math.floor(Math.random() * palette.length)],
        };
      });

      nodes = Array.from({ length: nodeCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.26,
        vy: (Math.random() - 0.5) * 0.26,
        radius: 1.4 + Math.random() * 1.4,
        color: palette[Math.floor(Math.random() * palette.length)],
      }));

      pulses = Array.from({ length: pulseCount }, () => ({
        fromIdx: Math.floor(Math.random() * nodeCount),
        toIdx: Math.floor(Math.random() * nodeCount),
        progress: Math.random(),
        speed: 0.008 + Math.random() * 0.01,
        color: isDark ? '34, 211, 238' : '37, 99, 235',
      }));
    };

    const pickConnectedNeighbor = (fromIdx: number, maxDistSq: number): number => {
      const origin = nodes[fromIdx];
      if (!origin) return 0;
      const candidates: number[] = [];
      for (let i = 0; i < nodes.length; i++) {
        if (i === fromIdx) continue;
        const dx = nodes[i].x - origin.x;
        const dy = nodes[i].y - origin.y;
        if (dx * dx + dy * dy <= maxDistSq) {
          candidates.push(i);
        }
      }
      if (candidates.length === 0) {
        return (fromIdx + 1) % nodes.length;
      }
      return candidates[Math.floor(Math.random() * candidates.length)];
    };

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const maxConnDist = width < 768 ? 125 : 170;
      const maxConnDistSq = maxConnDist * maxConnDist;

      // 1. Update & render depth-layered background particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (animate) {
          p.x += p.vx;
          p.y += p.vy;
          p.phase += p.pulseSpeed;

          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
        }

        const alpha = p.baseAlpha * (0.62 + 0.38 * Math.sin(p.phase));
        ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        // Soft glow halo on larger foreground particles
        if (p.depth > 0.78 && isDark) {
          ctx.fillStyle = `rgba(${p.color}, ${(alpha * 0.2).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 3.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Update neural network hub nodes
      if (animate) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx;
          n.y += n.vy;
          if (n.x <= 0 || n.x >= width) n.vx *= -1;
          if (n.y <= 0 || n.y >= height) n.vy *= -1;
        }
      }

      // 3. Draw interconnected neural lines
      ctx.lineWidth = 0.8;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxConnDistSq) {
            const distRatio = 1 - Math.sqrt(distSq) / maxConnDist;
            const lineAlpha = (isDark ? 0.22 : 0.11) * distRatio;
            ctx.strokeStyle = `rgba(${a.color}, ${lineAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // 4. Draw neural nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const nodeAlpha = isDark ? 0.65 : 0.28;
        ctx.fillStyle = `rgba(${n.color}, ${nodeAlpha})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();

        if (isDark) {
          ctx.fillStyle = `rgba(${n.color}, 0.16)`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Animate signal light pulses along neural connections
      if (animate) {
        for (let i = 0; i < pulses.length; i++) {
          const pulse = pulses[i];
          const from = nodes[pulse.fromIdx];
          const to = nodes[pulse.toIdx];
          if (!from || !to) continue;

          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const distSq = dx * dx + dy * dy;

          if (distSq > maxConnDistSq * 1.35 || pulse.progress >= 1) {
            pulse.fromIdx = pulse.progress >= 1 ? pulse.toIdx : Math.floor(Math.random() * nodes.length);
            pulse.toIdx = pickConnectedNeighbor(pulse.fromIdx, maxConnDistSq);
            pulse.progress = 0;
          } else {
            pulse.progress += pulse.speed;
            const px = from.x + dx * pulse.progress;
            const py = from.y + dy * pulse.progress;
            const pulseAlpha = isDark ? 0.85 : 0.45;

            ctx.fillStyle = `rgba(${pulse.color}, ${pulseAlpha})`;
            ctx.beginPath();
            ctx.arc(px, py, 1.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(${pulse.color}, ${(pulseAlpha * 0.24).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, 5.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    const tick = () => {
      if (reducedMotion || document.hidden) return;
      drawFrame(true);
      animationFrameId = window.requestAnimationFrame(tick);
    };

    setupScene();
    drawFrame(!reducedMotion);
    if (!reducedMotion && !document.hidden) {
      animationFrameId = window.requestAnimationFrame(tick);
    }

    const handleResize = () => {
      window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        setupScene();
        drawFrame(!reducedMotion);
      }, 150);
    };

    const handleVisibility = () => {
      window.cancelAnimationFrame(animationFrameId);
      if (!document.hidden && !reducedMotion) {
        animationFrameId = window.requestAnimationFrame(tick);
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      window.cancelAnimationFrame(animationFrameId);
      drawFrame(!reducedMotion);
      if (!reducedMotion && !document.hidden) {
        animationFrameId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.clearTimeout(resizeTimeout);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, [isDark]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 overflow-hidden pointer-events-none select-none transition-colors duration-300 ${
        isDark
          ? 'bg-gradient-to-b from-[#03050C] via-[#060C1F] to-[#030612]'
          : 'bg-gradient-to-b from-slate-50 via-[#EFF4FF] to-slate-100'
      }`}
    >
      {/* Moving Gradient Light Waves */}
      <div
        className={`animate-bg-wave-a absolute -top-1/4 -left-1/5 w-[75vw] h-[65vh] rounded-full blur-3xl ${
          isDark
            ? 'bg-[radial-gradient(ellipse_at_center,rgba(37,99,235,0.22)_0%,rgba(6,182,212,0.08)_45%,transparent_72%)]'
            : 'bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.12)_0%,transparent_70%)]'
        }`}
      />
      <div
        className={`animate-bg-wave-b absolute -bottom-1/4 -right-1/5 w-[78vw] h-[68vh] rounded-full blur-3xl ${
          isDark
            ? 'bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.22)_0%,rgba(59,130,246,0.09)_45%,transparent_72%)]'
            : 'bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.1)_0%,transparent_70%)]'
        }`}
      />

      {/* Soft Floating Glowing AI Orbs */}
      <div
        className={`animate-bg-orb-a absolute top-[18%] left-[12%] w-56 h-56 sm:w-72 sm:h-72 rounded-full blur-3xl ${
          isDark ? 'bg-cyan-500/10' : 'bg-cyan-400/10'
        }`}
      />
      <div
        className={`animate-bg-orb-b absolute bottom-[22%] right-[14%] w-64 h-64 sm:w-80 sm:h-80 rounded-full blur-3xl ${
          isDark ? 'bg-violet-500/12' : 'bg-indigo-400/10'
        }`}
      />

      {/* Subtle Slowly Rotating Geometric Shapes */}
      <svg
        className={`animate-bg-geo hidden md:block absolute top-[12%] right-[8%] w-72 h-72 ${
          isDark ? 'text-blue-400/[0.06]' : 'text-blue-600/[0.05]'
        }`}
        viewBox="0 0 200 200"
        fill="none"
      >
        <polygon
          points="100,12 176,56 176,144 100,188 24,144 24,56"
          stroke="currentColor"
          strokeWidth="1"
        />
        <polygon
          points="100,34 157,67 157,133 100,166 43,133 43,67"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeDasharray="4 4"
        />
      </svg>

      {/* Slowly Moving Digital Perspective Grid */}
      <div className="absolute inset-x-0 bottom-0 h-[44vh] overflow-hidden opacity-85">
        <div
          className="animate-bg-grid absolute -inset-x-[35%] -top-12 h-[220%]"
          style={{
            backgroundImage: isDark
              ? 'linear-gradient(to right, rgba(56, 189, 248, 0.075) 1px, transparent 1px), linear-gradient(to bottom, rgba(59, 130, 246, 0.075) 1px, transparent 1px)'
              : 'linear-gradient(to right, rgba(37, 99, 235, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(37, 99, 235, 0.06) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 45%, black 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 45%, black 100%)',
          }}
        />
      </div>

      {/* Canvas Neural Network + Floating Depth Particles + Traveling Pulses */}
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />

      {/* Subtle Readability Vignette */}
      <div
        className={`absolute inset-0 ${
          isDark
            ? 'bg-[radial-gradient(circle_at_center,transparent_35%,rgba(3,5,12,0.55)_100%)]'
            : 'bg-[radial-gradient(circle_at_center,transparent_45%,rgba(241,245,249,0.5)_100%)]'
        }`}
      />
    </div>
  );
}
