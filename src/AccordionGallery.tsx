import React, { useRef, useEffect, useState, useCallback } from 'react';
import { gsap } from 'gsap';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './AccordionGallery.css';

export interface AccordionGalleryItem {
  image: string;
  staticImage?: string;
  label: string;
  actionLabel?: string;
  alt?: string;
  link?: string;
  onSelect?: () => void;
  objectPosition?: string;
}

interface AccordionGalleryProps {
  items: AccordionGalleryItem[];
  defaultIndex?: number;
  accentColor?: string;
  overlayColor?: string;
  textColor?: string;
  height?: number;
  gap?: number;
  radius?: number;
  expandRatio?: number;
  orientation?: 'horizontal' | 'vertical';
  duration?: number;
  ease?: string;
  parallax?: number;
  tilt?: number;
  stagger?: number;
  showLabels?: boolean;
  grayscale?: boolean;
  className?: string;
}

export default function AccordionGallery({
  items,
  defaultIndex = 0,
  accentColor = '#C41212',
  overlayColor = '#121212',
  textColor = '#ffffff',
  height = 480,
  gap = 12,
  radius = 16,
  expandRatio = 0.62,
  orientation = 'horizontal',
  duration = 0.65,
  ease = 'power2.out',
  parallax = 0.35,
  tilt = 4,
  stagger = 0.04,
  showLabels = true,
  grayscale = true,
  className = '',
}: AccordionGalleryProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mediaRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const textRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const firstRunRef = useRef(true);
  const mediaSizeRef = useRef(420);

  const dragRef = useRef<{
    pointerId: number | null;
    startX: number;
    moved: boolean;
  }>({
    pointerId: null,
    startX: 0,
    moved: false,
  });

  const vertical = orientation === 'vertical';
  const count = items?.length ?? 0;
  const [active, setActive] = useState(
    Math.min(Math.max(defaultIndex, 0), Math.max(0, count - 1))
  );

  useEffect(() => {
    setActive(Math.min(Math.max(defaultIndex, 0), Math.max(0, count - 1)));
  }, [defaultIndex, count]);

  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActive((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActive((prev) => (prev + 1) % count);
  }, [count]);

  const applyLayout = useCallback(
    (animateLayout: boolean) => {
      try {
        const panels = panelRefs.current;
        if (!panels.length || count === 0) return;

        const r = Math.min(Math.max(expandRatio, 0.2), 0.9);
        const grow = count > 1 ? (r * (count - 1)) / (1 - r) : 1;
        const mediaSize = mediaSizeRef.current;

        tlRef.current?.kill();
        const dur = animateLayout && !prefersReduced ? duration : 0;
        const tl = gsap.timeline();

        panels.forEach((panel, i) => {
          if (!panel) return;
          const isActive = i === active;
          const media = mediaRefs.current[i];
          const bar = barRefs.current[i];
          const text = textRefs.current[i];

          const rot = isActive ? 0 : i < active ? tilt : -tilt;
          const rotProp = vertical ? { rotateX: -rot } : { rotateY: rot };

          tl.to(panel, { flexGrow: isActive ? grow : 1, ...rotProp, duration: dur, ease }, 0);

          if (media) {
            const drift = Math.max(-1.5, Math.min(1.5, active - i));
            const shift = drift * parallax * mediaSize * 0.04;
            const gray = grayscale ? (isActive ? 0 : 0.88) : 0;
            tl.to(
              media,
              {
                xPercent: -50,
                yPercent: -50,
                x: vertical ? 0 : isActive ? 0 : shift,
                y: vertical ? (isActive ? 0 : shift) : 0,
                '--ag-gray': gray,
                '--ag-dim': isActive ? 0.04 : 0.26,
                duration: dur,
                ease,
              },
              0
            );
          }

          if (showLabels && bar && text) {
            if (isActive) {
              tl.to(
                [bar, text],
                { opacity: 1, x: 0, duration: dur, ease, stagger: prefersReduced ? 0 : stagger },
                0
              );
            } else {
              tl.to([bar, text], { opacity: 0, x: -12, duration: dur * 0.45, ease }, 0);
            }
          }
        });

        tlRef.current = tl;
      } catch {
        // fallback silencioso
      }
    },
    [
      active,
      count,
      expandRatio,
      duration,
      ease,
      vertical,
      tilt,
      parallax,
      grayscale,
      showLabels,
      stagger,
      prefersReduced,
    ]
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const total = vertical ? rect.height : rect.width;
      const usable = Math.max(total - gap * Math.max(0, count - 1), 160);
      const size = Math.max(220, usable * Math.min(Math.max(expandRatio, 0.2), 0.9) * 1.15);
      mediaSizeRef.current = size;
      el.style.setProperty('--ag-media-size', `${size}px`);
      applyLayout(!firstRunRef.current);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [applyLayout, gap, count, expandRatio, vertical]);

  useEffect(() => {
    applyLayout(!firstRunRef.current);
    firstRunRef.current = false;
  }, [applyLayout]);

  useEffect(() => () => {
    tlRef.current?.kill();
  }, []);

  if (!items || items.length === 0) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 45 && !dragRef.current.moved) {
      dragRef.current.moved = true;
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
      dragRef.current.startX = e.clientX;
    }
  };

  const handlePointerUp = (i: number, item: AccordionGalleryItem) => {
    const wasDragging = dragRef.current.moved;
    dragRef.current = { pointerId: null, startX: 0, moved: false };
    if (wasDragging) return;

    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 640;
    if (isMobile) {
      item.onSelect?.();
      return;
    }

    if (i !== active) {
      setActive(i);
    } else {
      item.onSelect?.();
    }
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent, item: AccordionGalleryItem) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (i !== active) {
        setActive(i);
      } else {
        item.onSelect?.();
      }
    }
  };

  return (
    <div className="relative select-none">
      <div
        ref={rootRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        className={`accordion-gallery${vertical ? ' accordion-gallery--vertical' : ''}${
          className ? ` ${className}` : ''
        }`}
        style={
          {
            '--ag-accent': accentColor,
            '--ag-overlay': overlayColor,
            '--ag-text': textColor,
            '--ag-gap': `${gap}px`,
            '--ag-radius': `${radius}px`,
            height: vertical ? `${Math.round(height * 1.6)}px` : `${height}px`,
          } as React.CSSProperties
        }
        role="list"
        aria-label="Serviços Roma Studio"
      >
        {items.map((item, i) => {
          const isActive = i === active;
          return (
            <div
              key={item.label}
              ref={(el) => {
                panelRefs.current[i] = el;
              }}
              className={`ag-panel${isActive ? ' ag-panel--active' : ''}`}
              style={{
                borderRadius: `${radius}px`,
                flexGrow: isActive ? 2.6 : 1,
              }}
              onPointerUp={() => handlePointerUp(i, item)}
              onKeyDown={(e) => handleKeyDown(i, e, item)}
              role="listitem"
              tabIndex={0}
              aria-current={isActive ? 'true' : undefined}
              aria-label={item.label}
            >
              <span className="ag-panel__frame">
                <span
                  className="ag-panel__media"
                  ref={(el) => {
                    mediaRefs.current[i] = el;
                  }}
                  style={{
                    transform: 'translate(-50%, -50%)',
                    width: '100%',
                    height: '100%',
                  }}
                >
                  <img
                    src={prefersReduced && item.staticImage ? item.staticImage : item.image}
                    alt={item.alt || item.label}
                    draggable={false}
                    style={{
                      objectPosition: item.objectPosition || 'center center',
                    }}
                  />
                </span>
                <span className="ag-panel__overlay" aria-hidden="true" />
              </span>
              {showLabels && (
                <span className="ag-panel__label" aria-hidden="true">
                  <span
                    className="ag-panel__bar"
                    ref={(el) => {
                      barRefs.current[i] = el;
                    }}
                    style={{ opacity: isActive ? 1 : 0 }}
                  />
                  <span
                    className="ag-panel__text"
                    ref={(el) => {
                      textRefs.current[i] = el;
                    }}
                    style={{ opacity: isActive ? 1 : 0 }}
                  >
                    {item.label} — {item.actionLabel ?? 'Tenho Interesse'} ↗
                  </span>
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Controles suaves por setinhas + indicadores (somente desktop/tablet) */}
      <div className="ag-controls">
        <div className="flex items-center gap-2">
          {items.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setActive(idx)}
              aria-label={`Selecionar ${item.label}`}
              className={`h-2 transition-all cursor-pointer rounded-full ${
                idx === active ? 'w-8 bg-[#C41212]' : 'w-2.5 bg-[#121212]/25 hover:bg-[#121212]/45'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Serviço anterior"
            className="w-11 h-11 border border-[#121212]/20 bg-[#F6F2E9] hover:border-[#C41212] hover:text-[#C41212] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Próximo serviço"
            className="w-11 h-11 border border-[#121212]/20 bg-[#F6F2E9] hover:border-[#C41212] hover:text-[#C41212] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}