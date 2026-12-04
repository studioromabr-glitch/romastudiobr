import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';

interface MoedaRomaProps {
  frontSrc: string;
  backSrc: string;
  size?: number;
}

type CoinSide = 'front' | 'back';

function flipFairCoin(): CoinSide {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % 2 === 0 ? 'front' : 'back';
  }
  return Math.random() < 0.5 ? 'front' : 'back';
}

export default function MoedaRoma({
  frontSrc,
  backSrc,
  size = 350,
}: MoedaRomaProps) {
  const [spinning, setSpinning] = useState(false);
  const [frontReady, setFrontReady] = useState(false);
  const [backReady, setBackReady] = useState(false);
  const ready = frontReady && backReady;
  const frontRef = useRef<HTMLImageElement | null>(null);
  const backRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setFrontReady(false);
    setBackReady(false);
    const decode = async (img: HTMLImageElement | null, setReady: (value: boolean) => void) => {
      if (!img) return;
      try {
        await img.decode();
        if (!cancelled && img.naturalWidth > 0) setReady(true);
      } catch {
        // Keep the available face visible and interaction disabled if loading fails.
      }
    };
    void decode(frontRef.current, setFrontReady);
    void decode(backRef.current, setBackReady);
    return () => { cancelled = true; };
  }, [frontSrc, backSrc]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const spinAnim = useRef<ReturnType<typeof animate> | null>(null);
  const grip = useRef<{
    id: number;
    startX: number;
    baseDeg: number;
    moved: boolean;
  } | null>(null);

  const turn = useMotionValue(0);
  const tiltX = useSpring(0, { stiffness: 200, damping: 24, mass: 0.7 });
  const tiltY = useSpring(0, { stiffness: 200, damping: 24, mass: 0.7 });
  const liftZ = useSpring(1, { stiffness: 260, damping: 22 });

  const sweepA = useMotionValue(-35);
  const sweepB = useMotionValue(135);

  useEffect(() => {
    if (!ready) return;
    const animA = animate(sweepA, [-45, 145], {
      duration: 5.5,
      repeat: Infinity,
      repeatType: 'mirror',
      ease: 'easeInOut',
    });

    const animB = animate(sweepB, [140, -40], {
      duration: 7.2,
      repeat: Infinity,
      repeatType: 'mirror',
      ease: 'easeInOut',
    });

    return () => {
      animA.stop();
      animB.stop();
      spinAnim.current?.stop();
    };
  }, [ready, sweepA, sweepB]);

  const combinedY = useTransform([turn, tiltY], ([t, y]) => Number(t) + Number(y));
  const rotorTransform = useMotionTemplate`perspective(1200px) scale(${liftZ}) rotateX(${tiltX}deg) rotateY(${combinedY}deg)`;

  const facing = useTransform(turn, (t) => Math.abs(Math.cos((Number(t) * Math.PI) / 180)));
  const shadowScaleX = useTransform(facing, (f) => 0.16 + 0.84 * f);
  const shadowOpacity = useTransform(facing, (f) => 0.12 + 0.32 * f * f);

  const crossReflectionBg = useMotionTemplate`
    linear-gradient(
      -32deg,
      transparent 0%,
      transparent calc(${sweepA}% - 14%),
      rgba(218, 224, 232, 0.08) calc(${sweepA}% - 7%),
      rgba(244, 247, 250, 0.38) ${sweepA}%,
      rgba(195, 203, 214, 0.16) calc(${sweepA}% + 6%),
      transparent calc(${sweepA}% + 15%),
      transparent 100%
    ),
    linear-gradient(
      28deg,
      transparent 0%,
      transparent calc(${sweepB}% - 12%),
      rgba(226, 232, 240, 0.06) calc(${sweepB}% - 6%),
      rgba(255, 255, 255, 0.28) ${sweepB}%,
      transparent calc(${sweepB}% + 12%),
      transparent 100%
    )
  `;

  const spinCoin = () => {
    if (!ready || spinning) return;
    setSpinning(true);

    const outcome = flipFairCoin();

    spinAnim.current?.stop();
    const current = turn.get();
    const nextFullCycle = Math.ceil(current / 360) * 360;
    const extraSpins = 360 * 5;
    const targetDeg =
      outcome === 'front' ? nextFullCycle + extraSpins : nextFullCycle + extraSpins + 180;

    spinAnim.current = animate(turn, targetDeg, {
      duration: 2.3,
      ease: [0.16, 1, 0.3, 1],
      onComplete: () => {
        turn.jump(outcome === 'front' ? 0 : 180);
        setSpinning(false);
        liftZ.set(1);
      },
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ready || e.button !== 0 || spinning) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignora
    }
    grip.current = {
      id: e.pointerId,
      startX: e.clientX,
      baseDeg: turn.get(),
      moved: false,
    };
    liftZ.set(1.03);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ready) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    sweepA.set(-20 + px * 130);
    sweepB.set(130 - py * 120);

    const g = grip.current;
    if (g && g.id === e.pointerId && !spinning) {
      const dx = e.clientX - g.startX;
      if (Math.abs(dx) > 6) {
        g.moved = true;
      }
      if (g.moved) {
        turn.set(g.baseDeg + (dx / rect.width) * 180);
      }
      return;
    }

    if (!spinning) {
      tiltX.set((0.5 - py) * 18);
      tiltY.set((px - 0.5) * 18);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignora
    }

    if (!spinning) {
      spinCoin();
    }
  };

  const handlePointerLeave = () => {
    if (!grip.current) {
      tiltX.set(0);
      tiltY.set(0);
      liftZ.set(1);
    }
  };

  return (
    <div className="flex w-full min-w-0 flex-col items-center select-none">
      <div
        ref={rootRef}
        role="button"
        tabIndex={ready ? 0 : -1}
        aria-disabled={!ready}
        aria-label="Moeda Roma Studio — Cara ou Coroa"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            spinCoin();
          }
        }}
        style={{ width: `min(100%, ${size}px)`, aspectRatio: '1 / 1', flexShrink: 0 }}
        className="relative rounded-full outline-none touch-none cursor-pointer"
      >
        <motion.span
          aria-hidden="true"
          style={{ scaleX: shadowScaleX, opacity: shadowOpacity, visibility: frontReady ? 'visible' : 'hidden' }}
          className="absolute -bottom-5 left-[12%] right-[12%] h-7 rounded-full bg-black blur-xl pointer-events-none"
        />

        <motion.div
          style={{
            transform: rotorTransform,
            transformStyle: 'preserve-3d',
          }}
          className="relative w-full h-full rounded-full"
        >
          {/* Frente: Moeda Roma Studio */}
          <div
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', visibility: frontReady ? 'visible' : 'hidden' }}
            className="absolute inset-0 rounded-full overflow-hidden border border-[#2b2118]/45 shadow-2xl"
          >
            <img
              ref={frontRef}
              src={frontSrc}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              alt="Moeda Roma Studio"
              draggable={false}
              className="w-full h-full object-cover scale-[1.06] contrast-110"
            />
            <motion.span
              aria-hidden="true"
              style={{ background: crossReflectionBg, opacity: ready ? 1 : 0 }}
              className="absolute inset-0 rounded-full pointer-events-none mix-blend-screen"
            />
          </div>

          {/* Verso: Moeda Soluções Digitais */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              visibility: ready ? 'visible' : 'hidden',
            }}
            className="absolute inset-0 rounded-full overflow-hidden border border-[#2b2118]/45 shadow-2xl"
          >
            <img
              ref={backRef}
              src={backSrc}
              loading="eager"
              decoding="async"
              alt="Moeda Soluções Digitais"
              draggable={false}
              className="w-full h-full object-cover scale-[1.06] contrast-110"
            />
            <motion.span
              aria-hidden="true"
              style={{ background: crossReflectionBg, opacity: ready ? 1 : 0 }}
              className="absolute inset-0 rounded-full pointer-events-none mix-blend-screen"
            />
          </div>
        </motion.div>
      </div>

      {/* Texto principal + Mensagem de incentivo ao clique */}
      <div className="mt-6 flex flex-col items-center gap-1.5 text-center">
        <button
          type="button"
          disabled={!ready || spinning}
          onClick={spinCoin}
          className="text-xs uppercase tracking-[0.26em] text-[#121212]/80 hover:text-[#C41212] font-bold transition-colors cursor-pointer"
        >
          {spinning ? 'GIRANDO...' : 'CARA OU COROA?'}
        </button>

        <p className="text-xs text-[#121212]/65 font-medium">
          {spinning
            ? 'A moeda está girando...'
            : 'Clique na moeda para girar e ver onde ela para.'}
        </p>
      </div>
    </div>
  );
}