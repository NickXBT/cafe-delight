import React, { useEffect, useRef, useState } from 'react';

interface BurgerHeroFallbackProps {
  exploded?: boolean;
}

export const BurgerHeroFallback: React.FC<BurgerHeroFallbackProps> = ({ exploded = true }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const handleMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt({ x: -ny * 10, y: nx * 14 });
    };
    const handleLeave = () => setTilt({ x: 0, y: 0 });
    el.addEventListener('mousemove', handleMove);
    el.addEventListener('mouseleave', handleLeave);
    return () => {
      el.removeEventListener('mousemove', handleMove);
      el.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  const layers = [
    { label: 'Glazed Sesame Brioche', offset: exploded ? '-translate-y-4 translate-x-2' : 'translate-y-0', pos: 'top-6 left-4 sm:left-0' },
    { label: 'Aged Cheddar Melt', offset: exploded ? '-translate-y-1 -translate-x-2' : 'translate-y-0', pos: 'top-20 right-2 sm:-right-4' },
    { label: 'Heirloom Tomato & Oakleaf', offset: exploded ? 'translate-y-1 translate-x-2' : 'translate-y-0', pos: 'bottom-24 left-2 sm:-left-4' },
    { label: 'Flame-Seared Patty & Truffle Aioli', offset: exploded ? 'translate-y-3 -translate-x-1' : 'translate-y-0', pos: 'bottom-8 right-4 sm:right-0' },
  ];

  return (
    <div
      ref={containerRef}
      className="relative mx-auto flex h-[380px] w-full max-w-[460px] items-center justify-center sm:h-[460px]"
      style={{ perspective: '1000px' }}
    >
      {/* Warm Golden Aura */}
      <div className="absolute inset-8 rounded-full bg-gradient-to-tr from-amber-500/30 via-orange-400/15 to-transparent blur-3xl" />

      <div
        className="relative h-[300px] w-[300px] sm:h-[360px] sm:w-[360px] transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[2.5rem] border border-amber-400/25 bg-espresso-900 shadow-[0_35px_80px_-20px_rgba(229,154,45,0.45)]">
          <img
            src="/images/burger-truffle.jpg"
            alt="Truffle Gold Brioche Burger"
            className="h-full w-full object-cover scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso-950/80 via-transparent to-amber-500/10" />
        </div>

        {/* Depth layer callouts */}
        {layers.map((layer) => (
          <div
            key={layer.label}
            className={`absolute ${layer.pos} ${layer.offset} transition-transform duration-700 hidden sm:flex items-center gap-2 rounded-full border border-amber-300/30 bg-espresso-950/85 px-3 py-1.5 text-[11px] font-medium text-cream-100 shadow-lg backdrop-blur-md`}
            style={{ transform: 'translateZ(32px)' }}
          >
            <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#f5b041]" />
            {layer.label}
          </div>
        ))}
      </div>
    </div>
  );
};

