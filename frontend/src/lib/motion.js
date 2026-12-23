/* Reusable Anime.js v5 motion system for FraudLens GraphRAG.
 * Uses createScope() everywhere for safe React 19 StrictMode lifecycle cleanup
 * and honors prefers-reduced-motion strictly.
 */
import { useEffect, useRef } from 'react';
import { animate, createScope, createTimeline, onScroll, stagger, svg } from 'animejs';

export const EASE_SNAPPY = 'out(3)';
export const EASE_SMOOTH = 'out(4)';
export const EASE_DRAW = 'inOut(2)';

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

/** Tactile micro-feedback on click without interrupting layout or interaction. */
export function pulseElement(target, strength = 0.97) {
  if (!target || prefersReducedMotion()) return;
  animate(target, {
    scale: [strength, 1],
    duration: 180,
    ease: EASE_SNAPPY,
  });
}

/** Smooth circular SVG gauge sweep driven by Anime.js strokeDashoffset. */
export function animateRiskGauge(circleEl, fromOffset, toOffset) {
  if (!circleEl) return null;
  if (prefersReducedMotion()) {
    circleEl.setAttribute('stroke-dashoffset', String(toOffset));
    return null;
  }
  return animate(circleEl, {
    strokeDashoffset: [fromOffset, toOffset],
    duration: 560,
    ease: EASE_SMOOTH,
  });
}

/** Sequenced boot choreography: Brand SVG draw, sidebar stagger, and topbar slide. */
export function useAppBootMotion(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return undefined;

    const scope = createScope({ root }).add(() => {
      const tl = createTimeline({ defaults: { ease: EASE_SNAPPY } });

      const drawables = root.querySelectorAll('.brand-draw');
      if (drawables.length > 0) {
        tl.add(svg.createDrawable(drawables), {
          draw: ['0 0', '0 1'],
          duration: 520,
          delay: stagger(60),
          ease: EASE_DRAW,
        }, 0);
      }

      tl.add('.brand-dot', {
        scale: [0.25, 1],
        opacity: [0, 1],
        duration: 320,
      }, 220);

      tl.add('.sidebar .nav-item, .sidebar .preset-item', {
        opacity: [0, 1],
        x: [-10, 0],
        duration: 320,
        delay: stagger(28),
      }, 40);

      tl.add('.topbar', {
        opacity: [0, 1],
        y: [-6, 0],
        duration: 300,
      }, 0);
    });

    return () => scope.revert();
  }, [rootRef]);
}

/** Choreographed verdict, citation, 2-hop graph path, and tool trace sequence. */
export function useInvestigationMotion(rootRef, triggerKey) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !triggerKey || prefersReducedMotion()) return undefined;

    const scope = createScope({ root }).add(() => {
      const tl = createTimeline({ defaults: { ease: EASE_SNAPPY } });

      tl.add('.verdict-strip .verdict-stat', {
        opacity: [0, 1],
        y: [8, 0],
        duration: 300,
        delay: stagger(26),
      }, 0);

      tl.add('.citations-row .cite-chip', {
        opacity: [0, 1],
        scale: [0.92, 1],
        duration: 240,
        delay: stagger(22),
      }, 80);

      const graphNodes = root.querySelectorAll('.graph-flow > *');
      if (graphNodes.length > 0) {
        tl.add(graphNodes, {
          opacity: [0, 1],
          x: [-8, 0],
          duration: 260,
          delay: stagger(42),
        }, 90);
      }

      const traceItems = root.querySelectorAll('.timeline .tl-item');
      if (traceItems.length > 0) {
        tl.add(traceItems, {
          opacity: [0, 1],
          y: [7, 0],
          duration: 260,
          delay: stagger(40),
        }, 110);
      }
    });

    return () => scope.revert();
  }, [rootRef, triggerKey]);
}

/** Slide-fade entrance and animated risk bars for the 3-mode comparison matrix. */
export function useCompareMotion(containerRef, open, loading, itemCount) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !open || loading || itemCount === 0 || prefersReducedMotion()) return undefined;

    const scope = createScope({ root }).add(() => {
      const tl = createTimeline({ defaults: { ease: EASE_SNAPPY } });
      tl.add('.cmp-col', {
        opacity: [0, 1],
        y: [10, 0],
        duration: 300,
        delay: stagger(55),
      }, 0);
      tl.add('.cmp-bar > span', {
        scaleX: [0, 1],
        transformOrigin: '0% 50%',
        duration: 420,
        delay: stagger(55),
        ease: EASE_SMOOTH,
      }, 80);
    });

    return () => scope.revert();
  }, [containerRef, open, loading, itemCount]);
}

/** Ablation & Evals view: SVG chart bars, signal fills, rows, and scroll reveals. */
export function useBenchmarkMotion(rootRef, reportKey, rowCount) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || rowCount === 0 || prefersReducedMotion()) return undefined;

    const scope = createScope({ root }).add(() => {
      const tl = createTimeline({ defaults: { ease: EASE_SMOOTH } });

      tl.add('.kpi-tile', {
        opacity: [0, 1],
        y: [10, 0],
        duration: 340,
        delay: stagger(45),
      }, 0);

      tl.add('.svg-chart .prog-bar', {
        scaleY: [0, 1],
        transformOrigin: '50% 100%',
        duration: 480,
        delay: stagger(34),
      }, 80);

      tl.add('.signal-bars .signal-fill', {
        scaleX: [0, 1],
        transformOrigin: '0% 50%',
        duration: 460,
        delay: stagger(36),
      }, 120);

      tl.add('.data-table tbody tr', {
        opacity: [0, 1],
        x: [-6, 0],
        duration: 260,
        delay: stagger(28),
      }, 140);

      // Scroll-triggered entrance for below-the-fold insight cards (uses Anime.js onScroll)
      root.querySelectorAll('.insight-card').forEach((card) => {
        const rect = card.getBoundingClientRect();
        const inViewNow = rect.top < window.innerHeight * 0.96;
        if (inViewNow) {
          animate(card, { opacity: [0, 1], y: [12, 0], duration: 360, delay: 220, ease: EASE_SNAPPY });
        } else {
          animate(card, {
            opacity: [0, 1],
            y: [16, 0],
            duration: 380,
            ease: EASE_SNAPPY,
            autoplay: onScroll({
              target: card,
              enter: 'bottom-=24 top',
              repeat: false,
            }),
          });
        }
      });
    });

    return () => scope.revert();
  }, [rootRef, reportKey, rowCount]);
}

/** Staggered unit test rows and subtle confirmation pulse on completion. */
export function useTestsMotion(rootRef, status, rowCount) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return undefined;
    if (status !== 'pass' && status !== 'fail') return undefined;

    const scope = createScope({ root }).add(() => {
      animate('.test-status-ring', {
        scale: [0.82, 1.16, 1],
        duration: 380,
        ease: EASE_SNAPPY,
      });

      if (rowCount > 0) {
        animate('.test-list .test-row', {
          opacity: [0, 1],
          x: [-8, 0],
          duration: 240,
          delay: stagger(22),
          ease: EASE_SNAPPY,
        });
      }
    });

    return () => scope.revert();
  }, [rootRef, status, rowCount]);
}

/** Smooth scale-fade modal entrance for the Ctrl+K Command Palette. */
export function useModalMotion(dialogRef, open) {
  useEffect(() => {
    const el = dialogRef.current;
    if (!el || !open || prefersReducedMotion()) return undefined;
    const anim = animate(el, {
      opacity: [0, 1],
      scale: [0.97, 1],
      y: [-8, 0],
      duration: 180,
      ease: EASE_SNAPPY,
    });
    return () => anim.revert();
  }, [dialogRef, open]);
}

/** Subtle slide-up toast hook. */
export function useToastMotion() {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return undefined;
    const anim = animate(ref.current, {
      opacity: [0, 1],
      y: [10, 0],
      duration: 200,
      ease: EASE_SNAPPY,
    });
    return () => anim.revert();
  }, []);
  return ref;
}
