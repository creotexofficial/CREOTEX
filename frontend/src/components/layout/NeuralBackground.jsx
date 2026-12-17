import React, { useEffect, useRef } from 'react';
import { useCart } from '../../context/CartContext';

export const NeuralBackground = React.memo(() => {
  const { theme, storeSettings } = useCart();
  const isDark = theme === 'dark';
  const accentId = storeSettings?.storefrontAccentTheme || 'crimson';
  const canvasRef = useRef(null);
  const mousePos = useRef({ x: -1000, y: -1000 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!ctx) return;

    let animationFrameId = null;
    let isPaused = false;
    const prefersReducedMotion = Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    const resize = () => {
      if (canvas.width !== window.innerWidth) canvas.width = window.innerWidth;
      if (canvas.height !== window.innerHeight) canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const primaryRgb = (getComputedStyle(document.documentElement).getPropertyValue('--primary-rgb') || '239, 68, 68').trim() || '239, 68, 68';

    // Dark Mode: Gentle Top-to-Bottom Snow Rain Effect (pre-bucketed for minimal draw calls)
    const snowCount = Math.min(64, Math.max(30, Math.floor(window.innerWidth / 24)));
    const SNOW_FILL_STYLES = [
      'rgba(255, 255, 255, 0.38)',
      'rgba(255, 255, 255, 0.62)',
      'rgba(255, 255, 255, 0.82)',
      'rgba(226, 232, 240, 0.52)'
    ];
    const snowflakes = isDark
      ? Array.from({ length: snowCount }, () => {
          const depth = Math.random();
          const radius = 0.9 + depth * 2.2;
          const bucket = Math.random() > 0.25 ? Math.min(2, Math.floor(depth * 3)) : 3;
          return {
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            radius,
            speedY: 0.55 + depth * 1.45,
            wind: (Math.random() - 0.38) * 0.35,
            swayAmp: 0.25 + depth * 0.45,
            swaySpeed: 0.012 + Math.random() * 0.018,
            swayPhase: Math.random() * Math.PI * 2,
            bucket
          };
        })
      : [];

    // Light Mode: Subtle Neural Particle System
    const particleCount = !isDark
      ? Math.min(40, Math.max(20, Math.floor(window.innerWidth / 36)))
      : 0;
    const lightColors = [
      `rgba(${primaryRgb}, `,
      'rgba(71, 85, 105, ',
      'rgba(100, 116, 139, '
    ];
    const particles = !isDark
      ? Array.from({ length: particleCount }, () => {
          const colorPrefix = lightColors[Math.floor(Math.random() * lightColors.length)];
          return {
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.7,
            vy: (Math.random() - 0.5) * 0.7,
            baseRadius: Math.random() * 2 + 1.2,
            radius: Math.random() * 2 + 1.2,
            pulseAngle: Math.random() * Math.PI * 2,
            pulseSpeed: 0.03 + Math.random() * 0.03,
            color: colorPrefix
          };
        })
      : [];

    const renderSnowFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const buckets = [[], [], [], []];
      for (let i = 0; i < snowflakes.length; i++) {
        const flake = snowflakes[i];
        if (!prefersReducedMotion) {
          flake.swayPhase += flake.swaySpeed;
          flake.y += flake.speedY;
          flake.x += flake.wind + Math.sin(flake.swayPhase) * flake.swayAmp;

          if (flake.y - flake.radius > h) {
            flake.y = -flake.radius - Math.random() * 18;
            flake.x = Math.random() * w;
          }
          if (flake.x < -10) flake.x = w + 8;
          else if (flake.x > w + 10) flake.x = -8;
        }
        buckets[flake.bucket].push(flake);
      }

      for (let b = 0; b < buckets.length; b++) {
        const group = buckets[b];
        if (group.length === 0) continue;
        ctx.beginPath();
        for (let i = 0; i < group.length; i++) {
          const flake = group[i];
          ctx.moveTo(flake.x + flake.radius, flake.y);
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        }
        ctx.fillStyle = SNOW_FILL_STYLES[b];
        ctx.fill();
      }
    };

    const renderLightNeuralFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const mx = mousePos.current.x;
      const my = mousePos.current.y;
      const hasMouse = mx > 0 && my > 0;

      for (let i = 0; i < particleCount; i++) {
        const p1 = particles[i];

        if (!prefersReducedMotion) {
          p1.x += p1.vx;
          p1.y += p1.vy;

          if (p1.x < 0) { p1.x = 0; p1.vx *= -1; }
          else if (p1.x > w) { p1.x = w; p1.vx *= -1; }

          if (p1.y < 0) { p1.y = 0; p1.vy *= -1; }
          else if (p1.y > h) { p1.y = h; p1.vy *= -1; }

          p1.pulseAngle += p1.pulseSpeed;
          p1.radius = p1.baseRadius + Math.sin(p1.pulseAngle) * 0.5;

          if (hasMouse) {
            const dxMouse = mx - p1.x;
            const dyMouse = my - p1.y;
            const distSq = dxMouse * dxMouse + dyMouse * dyMouse;
            if (distSq < 32400) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / 180) * 0.65;
              p1.x += (dxMouse / dist) * force;
              p1.y += (dyMouse / dist) * force;
            }
          }
        }

        ctx.beginPath();
        ctx.arc(p1.x, p1.y, Math.max(0.8, p1.radius), 0, Math.PI * 2);
        ctx.fillStyle = p1.color + '0.75)';
        ctx.fill();

        let connections = 0;
        for (let j = i + 1; j < particleCount && connections < 3; j++) {
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < 18225) {
            connections++;
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / 135) * 0.18;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(${primaryRgb}, ${alpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      if (hasMouse) {
        let mouseConnections = 0;
        for (let i = 0; i < particleCount && mouseConnections < 8; i++) {
          const p = particles[i];
          const dx = mx - p.x;
          const dy = my - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 25600) {
            mouseConnections++;
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / 160) * 0.32;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mx, my);
            ctx.strokeStyle = `rgba(${primaryRgb}, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
    };

    const render = () => {
      if (isPaused) {
        animationFrameId = null;
        return;
      }
      if (isDark) {
        renderSnowFrame();
      } else {
        renderLightNeuralFrame();
      }
      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    const isFinePointer = !isDark && window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    const handleMouseMove = (e) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseLeave = () => {
      mousePos.current = { x: -1000, y: -1000 };
    };

    const handleVisibilityChange = () => {
      if (prefersReducedMotion) return;
      if (document.hidden) {
        isPaused = true;
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      } else if (isPaused) {
        isPaused = false;
        render();
      }
    };

    if (isFinePointer) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      window.addEventListener('mouseleave', handleMouseLeave, { passive: true });
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('resize', resize);
      if (isFinePointer) {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseleave', handleMouseLeave);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [theme, isDark, accentId]);

  return (
    <div className="home-neural-bg-root" style={{
      position: 'fixed',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 0,
      overflow: 'hidden',
      transform: 'translateZ(0)',
      willChange: 'transform',
      contain: 'strict'
    }}>
      {/* Particle Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none'
        }}
      />

      {/* Cyber Grid Texture Overlay */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: isDark
          ? `linear-gradient(to right, rgba(var(--primary-rgb, 239, 68, 68), 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(var(--primary-rgb, 239, 68, 68), 0.04) 1px, transparent 1px)`
          : `linear-gradient(to right, rgba(var(--primary-rgb, 239, 68, 68), 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(var(--primary-rgb, 239, 68, 68), 0.035) 1px, transparent 1px)`,
        backgroundSize: '40px 40px',
        opacity: isDark ? 0.75 : 0.6,
        pointerEvents: 'none'
      }} />
    </div>
  );
});

export default NeuralBackground;
