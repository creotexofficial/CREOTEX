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
    let animationFrameId;
    let isPaused = false;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const primaryRgb = (getComputedStyle(document.documentElement).getPropertyValue('--primary-rgb') || '239, 68, 68').trim() || '239, 68, 68';

    // Optimized Particle System (capped for smooth scrolling & low GPU load)
    const particleCount = Math.min(40, Math.max(20, Math.floor(window.innerWidth / 36)));

    const darkColors = [
      `rgba(${primaryRgb}, `,   // Active Theme Primary
      'rgba(228, 228, 231, ',   // Titanium Silver
      'rgba(161, 161, 170, '    // Brushed Gunmetal
    ];

    const lightColors = [
      `rgba(${primaryRgb}, `,   // Active Theme Primary
      'rgba(71, 85, 105, ',     // Slate
      'rgba(100, 116, 139, '    // Cool Steel
    ];

    const colors = isDark ? darkColors : lightColors;

    const particles = Array.from({ length: particleCount }, () => {
      const colorPrefix = colors[Math.floor(Math.random() * colors.length)];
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
    });

    const render = () => {
      if (isPaused) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const w = canvas.width;
      const h = canvas.height;
      const mx = mousePos.current.x;
      const my = mousePos.current.y;
      const hasMouse = mx > 0 && my > 0;

      for (let i = 0; i < particleCount; i++) {
        const p1 = particles[i];

        p1.x += p1.vx;
        p1.y += p1.vy;

        if (p1.x < 0) { p1.x = 0; p1.vx *= -1; }
        else if (p1.x > w) { p1.x = w; p1.vx *= -1; }

        if (p1.y < 0) { p1.y = 0; p1.vy *= -1; }
        else if (p1.y > h) { p1.y = h; p1.vy *= -1; }

        // Dynamic pulse
        p1.pulseAngle += p1.pulseSpeed;
        p1.radius = p1.baseRadius + Math.sin(p1.pulseAngle) * 0.5;

        // Mouse attraction
        if (hasMouse) {
          const dxMouse = mx - p1.x;
          const dyMouse = my - p1.y;
          const distSq = dxMouse * dxMouse + dyMouse * dyMouse;
          if (distSq < 32400) { // 180px
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / 180) * 0.65;
            p1.x += (dxMouse / dist) * force;
            p1.y += (dyMouse / dist) * force;
          }
        }

        // Draw particle
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, Math.max(0.8, p1.radius), 0, Math.PI * 2);
        ctx.fillStyle = p1.color + (isDark ? '0.85)' : '0.75)');
        ctx.fill();

        // Optimized connection lines (limit max connections per node to 3 for ultra-low CPU footprint)
        let connections = 0;
        for (let j = i + 1; j < particleCount && connections < 3; j++) {
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < 18225) { // 135px
            connections++;
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / 135) * (isDark ? 0.26 : 0.18);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = isDark
              ? `rgba(${primaryRgb}, ${alpha})`
              : `rgba(${primaryRgb}, ${alpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      // Connect near particles to active mouse cursor
      if (hasMouse) {
        let mouseConnections = 0;
        for (let i = 0; i < particleCount && mouseConnections < 8; i++) {
          const p = particles[i];
          const dx = mx - p.x;
          const dy = my - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 25600) { // 160px
            mouseConnections++;
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / 160) * (isDark ? 0.42 : 0.32);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mx, my);
            ctx.strokeStyle = `rgba(${primaryRgb}, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    const isFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    let scrollResumeTimer = null;

    const handleScroll = () => {
      if (!isPaused) {
        isPaused = true;
        cancelAnimationFrame(animationFrameId);
      }
      if (scrollResumeTimer) clearTimeout(scrollResumeTimer);
      scrollResumeTimer = setTimeout(() => {
        if (!document.hidden) {
          isPaused = false;
          render();
        }
      }, 180);
    };

    const handleMouseMove = (e) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseLeave = () => {
      mousePos.current = { x: -1000, y: -1000 };
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        isPaused = true;
        cancelAnimationFrame(animationFrameId);
      } else {
        isPaused = false;
        render();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    if (isFinePointer) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      window.addEventListener('mouseleave', handleMouseLeave, { passive: true });
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (scrollResumeTimer) clearTimeout(scrollResumeTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', handleScroll);
      if (isFinePointer) {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseleave', handleMouseLeave);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      cancelAnimationFrame(animationFrameId);
    };
  }, [theme, isDark, accentId]);

  return (
    <div className="home-neural-bg-root" style={{
      position: 'fixed',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 0,
      overflow: 'hidden'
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
