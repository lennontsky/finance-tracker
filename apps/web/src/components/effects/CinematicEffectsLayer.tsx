import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  useCinematicEffects,
  type ActiveCinematicEffect,
} from '../../contexts/CinematicEffectsContext';
import {
  BILL_SPRITE_SRC,
  COIN_SPRITE_SPEC,
  EFFECT_CATALOG,
  isExplosionEffectType,
  type MoneyEffectSpec,
  type SpriteGridSpec,
  type SpriteStripSpec,
} from './effect-catalog';

const MAX_CURSOR_SPARKLES = 20;
const SPARKLE_THROTTLE_MS = 50;
const SPARKLE_MIN_DISTANCE_PX = 14;
const SPARKLE_LIFETIME_MS = 520;
const SHAKE_DURATION_MS = 420;

const SPARKLE_COLORS = ['#10b981', '#fbbf24', '#34d399', '#f59e0b', '#818cf8'];

interface CursorSparkle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
}

function SpinningCoinSprite({ sizePx = COIN_SPRITE_SPEC.renderSizePx }: { sizePx?: number }) {
  return (
    <div
      style={{
        width: sizePx,
        height: sizePx,
        overflow: 'hidden',
      }}
    >
      <img
        src={COIN_SPRITE_SPEC.src}
        alt=""
        draggable={false}
        className="pixelated select-none"
        style={{
          display: 'block',
          width: COIN_SPRITE_SPEC.frames * sizePx,
          height: sizePx,
          maxWidth: 'none',
          animation: `ft-coin-spin ${COIN_SPRITE_SPEC.spinDurationMs}ms steps(${COIN_SPRITE_SPEC.frames}, end) infinite`,
        }}
      />
    </div>
  );
}

function computeSpriteDimensions(
  spec: SpriteStripSpec | SpriteGridSpec,
  scale: number,
  prefersReducedMotion: boolean,
): { width: number; height: number; showFlash: boolean } {
  let baseHeight = spec.sizePx;

  if (spec.fullscreen) {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    baseHeight = prefersReducedMotion
      ? Math.min(360, Math.round(Math.min(vw, vh) * 0.6))
      : Math.max(480, Math.round(Math.max(vw, vh) * 1.05));
  }

  const height = Math.round(baseHeight * scale);
  const width = Math.round(height * (spec.aspectRatio ?? 1));
  const showFlash = Boolean(spec.fullscreen && !prefersReducedMotion && scale >= 0.85);

  return { width, height, showFlash };
}

/**
 * Pure CSS horizontal spritesheet strip rendered with `steps(frames, end)` and
 * `image-rendering: pixelated` (zero JS animation frame loop).
 */
function StripSpriteEffect({
  effect,
  spec,
  prefersReducedMotion,
}: {
  effect: ActiveCinematicEffect;
  spec: SpriteStripSpec;
  prefersReducedMotion: boolean;
}) {
  const scale = effect.scale ?? 1;
  const { width, height, showFlash } = computeSpriteDimensions(
    spec,
    scale,
    prefersReducedMotion,
  );
  const category = isExplosionEffectType(effect.type) ? 'explosion' : effect.type;

  return (
    <>
      {showFlash && (
        <div
          data-testid="cinematic-explosion-flash"
          className="ft-explosion-flash fixed inset-0"
        />
      )}
      <div
        data-testid={`cinematic-effect-${effect.type}`}
        data-effect-kind="strip"
        data-effect-category={category}
        data-rotation={effect.rotationDeg ?? 0}
        style={{
          position: 'absolute',
          left: effect.x,
          top: effect.y,
          width,
          height,
          overflow: 'hidden',
          transform: effect.rotationDeg
            ? `translate(-50%, -50%) rotate(${effect.rotationDeg}deg)`
            : 'translate(-50%, -50%)',
          filter: effect.hueRotate ? `hue-rotate(${effect.hueRotate}deg)` : undefined,
        }}
      >
        <img
          src={spec.src}
          alt=""
          draggable={false}
          className={spec.pixelated ? 'pixelated select-none' : 'select-none'}
          style={{
            display: 'block',
            width: spec.frames * width,
            height,
            maxWidth: 'none',
            animation: `ft-sprite-strip ${spec.durationMs}ms steps(${spec.frames}, end) forwards`,
          }}
        />
      </div>
    </>
  );
}

/**
 * 2D grid spritesheet renderer for confetti, fireworks, and grid-based explosions.
 */
function GridSpriteEffect({
  effect,
  spec,
  prefersReducedMotion,
}: {
  effect: ActiveCinematicEffect;
  spec: SpriteGridSpec;
  prefersReducedMotion: boolean;
}) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const nextFrame = Math.min(
        spec.frames - 1,
        Math.floor((elapsed / spec.durationMs) * spec.frames),
      );
      setFrame(nextFrame);
      if (elapsed < spec.durationMs) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [spec.durationMs, spec.frames]);

  const col = frame % spec.cols;
  const row = Math.floor(frame / spec.cols);
  const scale = effect.scale ?? 1;
  const { width, height, showFlash } = computeSpriteDimensions(
    spec,
    scale,
    prefersReducedMotion,
  );
  const category = isExplosionEffectType(effect.type) ? 'explosion' : effect.type;

  return (
    <>
      {showFlash && (
        <div
          data-testid="cinematic-explosion-flash"
          className="ft-explosion-flash fixed inset-0"
        />
      )}
      <div
        data-testid={`cinematic-effect-${effect.type}`}
        data-effect-kind="grid"
        data-effect-category={category}
        data-rotation={effect.rotationDeg ?? 0}
        style={{
          position: 'absolute',
          left: effect.x,
          top: effect.y,
          width,
          height,
          overflow: 'hidden',
          transform: effect.rotationDeg
            ? `translate(-50%, -50%) rotate(${effect.rotationDeg}deg)`
            : 'translate(-50%, -50%)',
          filter: effect.hueRotate ? `hue-rotate(${effect.hueRotate}deg)` : undefined,
        }}
      >
        <img
          src={spec.src}
          alt=""
          draggable={false}
          className={spec.pixelated ? 'pixelated select-none' : 'select-none'}
          style={{
            display: 'block',
            width: spec.cols * width,
            height: spec.rows * height,
            maxWidth: 'none',
            transform: `translate3d(-${col * width}px, -${row * height}px, 0)`,
          }}
        />
      </div>
    </>
  );
}

const COIN_FOUNTAIN_TRAJECTORIES: Array<{
  kind: 'coin' | 'bill';
  sizePx: number;
  tx: number;
  peakY: number;
  ty: number;
  delayMs: number;
}> = [
  { kind: 'coin', sizePx: 44, tx: -275, peakY: -155, ty: 58, delayMs: 0 },
  { kind: 'bill', sizePx: 76, tx: -240, peakY: -190, ty: 44, delayMs: 40 },
  { kind: 'coin', sizePx: 50, tx: -205, peakY: -225, ty: 38, delayMs: 20 },
  { kind: 'coin', sizePx: 40, tx: -175, peakY: -145, ty: 66, delayMs: 110 },
  { kind: 'bill', sizePx: 88, tx: -145, peakY: -245, ty: 32, delayMs: 65 },
  { kind: 'coin', sizePx: 54, tx: -118, peakY: -205, ty: 46, delayMs: 15 },
  { kind: 'coin', sizePx: 42, tx: -92, peakY: -260, ty: 30, delayMs: 150 },
  { kind: 'coin', sizePx: 48, tx: -64, peakY: -180, ty: 62, delayMs: 80 },
  { kind: 'bill', sizePx: 72, tx: -38, peakY: -255, ty: 24, delayMs: 125 },
  { kind: 'coin', sizePx: 52, tx: -14, peakY: -235, ty: 36, delayMs: 35 },
  { kind: 'coin', sizePx: 46, tx: 10, peakY: -262, ty: 42, delayMs: 170 },
  { kind: 'bill', sizePx: 84, tx: 34, peakY: -215, ty: 28, delayMs: 55 },
  { kind: 'coin', sizePx: 54, tx: 60, peakY: -248, ty: 34, delayMs: 95 },
  { kind: 'coin', sizePx: 42, tx: 88, peakY: -175, ty: 64, delayMs: 205 },
  { kind: 'bill', sizePx: 78, tx: 116, peakY: -238, ty: 30, delayMs: 70 },
  { kind: 'coin', sizePx: 50, tx: 146, peakY: -195, ty: 52, delayMs: 25 },
  { kind: 'coin', sizePx: 40, tx: 178, peakY: -250, ty: 40, delayMs: 140 },
  { kind: 'coin', sizePx: 48, tx: 210, peakY: -165, ty: 56, delayMs: 185 },
  { kind: 'bill', sizePx: 86, tx: 242, peakY: -220, ty: 36, delayMs: 105 },
  { kind: 'coin', sizePx: 44, tx: 278, peakY: -140, ty: 62, delayMs: 50 },
  { kind: 'coin', sizePx: 52, tx: -158, peakY: -170, ty: 72, delayMs: 220 },
  { kind: 'coin', sizePx: 46, tx: -28, peakY: -135, ty: 76, delayMs: 240 },
  { kind: 'coin', sizePx: 50, tx: 76, peakY: -150, ty: 70, delayMs: 195 },
  { kind: 'coin', sizePx: 42, tx: 162, peakY: -130, ty: 74, delayMs: 230 },
];

const CASH_RAIN_ITEMS: Array<{
  kind: 'bill' | 'coin';
  leftPct: number;
  sizePx: number;
  dx: number;
  delayMs: number;
  durationMs: number;
  rotStart: number;
  rotEnd: number;
}> = Array.from({ length: 52 }, (_, idx) => {
  const isBill = idx % 5 !== 1 && idx % 5 !== 3; // 31 bills, 21 coins
  const leftPct = Number((2 + ((idx * 19.3) % 96)).toFixed(1));
  const wave = Math.floor(idx / 13); // 4 overlapping waves
  const delayMs = wave * 210 + ((idx * 53) % 180);
  const durationMs = 1400 + ((idx * 79) % 360);
  const dxSign = idx % 2 === 0 ? 1 : -1;
  const dx = dxSign * (24 + ((idx * 17) % 42));
  const rotStart = isBill ? dxSign * (-28 + ((idx * 13) % 18)) : 0;
  const rotEnd = isBill ? -dxSign * (18 + ((idx * 19) % 24)) : 0;
  const billSizes = [72, 88, 104];
  const coinSizes = [40, 48, 56];
  const sizePx = isBill
    ? billSizes[idx % billSizes.length]
    : coinSizes[idx % coinSizes.length];

  return {
    kind: isBill ? 'bill' : 'coin',
    leftPct,
    sizePx,
    dx,
    delayMs,
    durationMs,
    rotStart,
    rotEnd,
  };
});

function MoneyEffect({
  effect,
  spec,
  prefersReducedMotion,
}: {
  effect: ActiveCinematicEffect;
  spec: MoneyEffectSpec;
  prefersReducedMotion: boolean;
}) {
  if (spec.variant === 'coin_fountain') {
    const items = prefersReducedMotion
      ? COIN_FOUNTAIN_TRAJECTORIES.slice(0, 3)
      : COIN_FOUNTAIN_TRAJECTORIES;

    return (
      <div
        data-testid={`cinematic-effect-${effect.type}`}
        data-effect-kind="money"
        style={{
          position: 'absolute',
          left: effect.x,
          top: effect.y,
          width: 0,
          height: 0,
        }}
      >
        {items.map((item, idx) => {
          const halfW = item.sizePx / 2;
          const halfH = item.kind === 'bill' ? item.sizePx / 4 : item.sizePx / 2;
          const style = prefersReducedMotion
            ? ({
                position: 'absolute',
                left: -halfW + (idx - 1) * 44,
                top: -halfH - 12,
              } as CSSProperties)
            : ({
                position: 'absolute',
                left: -halfW,
                top: -halfH,
                '--tx': `${item.tx}px`,
                '--peak-y': `${item.peakY}px`,
                '--ty': `${item.ty}px`,
                animationDelay: `${item.delayMs}ms`,
              } as CSSProperties);

          return (
            <div
              key={idx}
              data-money-item={item.kind}
              className={prefersReducedMotion ? 'ft-gentle-fade' : 'ft-coin-pop'}
              style={style}
            >
              {item.kind === 'bill' ? (
                <img
                  src={BILL_SPRITE_SRC}
                  alt=""
                  draggable={false}
                  className="pixelated select-none"
                  style={{ width: item.sizePx, height: Math.round(item.sizePx / 2) }}
                />
              ) : (
                <SpinningCoinSprite sizePx={item.sizePx} />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // cash_rain across viewport width
  if (prefersReducedMotion) {
    return (
      <div
        data-testid={`cinematic-effect-${effect.type}`}
        data-effect-kind="money"
        style={{
          position: 'absolute',
          left: effect.x,
          top: effect.y,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div className="ft-gentle-fade flex items-center gap-3">
          <img
            src={BILL_SPRITE_SRC}
            alt=""
            draggable={false}
            className="pixelated select-none"
            style={{ width: 72, height: 36 }}
          />
          <SpinningCoinSprite sizePx={44} />
          <img
            src={BILL_SPRITE_SRC}
            alt=""
            draggable={false}
            className="pixelated select-none"
            style={{ width: 72, height: 36 }}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        data-testid="cinematic-cash-flash"
        className="ft-cash-flash fixed inset-0"
      />
      <div
        data-testid={`cinematic-effect-${effect.type}`}
        data-effect-kind="money"
        style={{
          position: 'absolute',
          inset: 0,
        }}
      >
        {CASH_RAIN_ITEMS.map((item, idx) => {
          const style = {
            position: 'absolute',
            left: `${item.leftPct}%`,
            top: -56,
            '--dx': `${item.dx}px`,
            '--fall-y': '108vh',
            '--rot-start': `${item.rotStart}deg`,
            '--rot-end': `${item.rotEnd}deg`,
            animationDuration: `${item.durationMs}ms`,
            animationDelay: `${item.delayMs}ms`,
          } as CSSProperties;

          return (
            <div key={idx} data-money-item={item.kind} className="ft-cash-fall" style={style}>
              {item.kind === 'bill' ? (
                <img
                  src={BILL_SPRITE_SRC}
                  alt=""
                  draggable={false}
                  className="pixelated select-none"
                  style={{ width: item.sizePx, height: Math.round(item.sizePx / 2) }}
                />
              ) : (
                <SpinningCoinSprite sizePx={item.sizePx} />
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

/**
 * Fixed portal overlay mounted on document.body rendering explosions, fireworks,
 * confetti, pixel coin fountains, cash rain, temporary screen shake, and optional
 * desktop cursor sparkles (`pointer: fine`).
 */
export function CinematicEffectsLayer() {
  const { settings, prefersReducedMotion, activeEffects, shakeNonce } =
    useCinematicEffects();
  const [sparkles, setSparkles] = useState<CursorSparkle[]>([]);
  const sparkleIdRef = useRef(0);
  const lastSparkleRef = useRef({ time: 0, x: -999, y: -999 });
  const sparkleTimersRef = useRef<Set<number>>(new Set());

  // Temporary screen shake on #root (no persistent transform left behind)
  useEffect(() => {
    if (shakeNonce === 0) return;
    if (!settings.screenShake || prefersReducedMotion) return;
    if (typeof document === 'undefined') return;

    const rootEl = document.getElementById('root');
    if (!rootEl) return;

    rootEl.classList.remove('ft-screen-shake');
    void rootEl.offsetWidth;
    rootEl.classList.add('ft-screen-shake');

    const timerId = window.setTimeout(() => {
      rootEl.classList.remove('ft-screen-shake');
    }, SHAKE_DURATION_MS);

    return () => {
      window.clearTimeout(timerId);
      rootEl.classList.remove('ft-screen-shake');
    };
  }, [shakeNonce, settings.screenShake, prefersReducedMotion]);

  // Pixel cursor sparkles (desktop `pointer: fine` only)
  useEffect(() => {
    if (
      !settings.enabled ||
      !settings.cursorSparkles ||
      prefersReducedMotion ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

    if (!window.matchMedia('(pointer: fine)').matches) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;

      const now = Date.now();
      const last = lastSparkleRef.current;
      if (now - last.time < SPARKLE_THROTTLE_MS) return;

      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      if (Math.hypot(dx, dy) < SPARKLE_MIN_DISTANCE_PX) return;

      lastSparkleRef.current = { time: now, x: event.clientX, y: event.clientY };

      const id = ++sparkleIdRef.current;
      const color = SPARKLE_COLORS[id % SPARKLE_COLORS.length];
      const size = id % 2 === 0 ? 6 : 8;

      setSparkles((prev) => {
        const next = [
          ...prev,
          { id, x: event.clientX, y: event.clientY, size, color },
        ];
        return next.length > MAX_CURSOR_SPARKLES
          ? next.slice(next.length - MAX_CURSOR_SPARKLES)
          : next;
      });

      const timerId = window.setTimeout(() => {
        sparkleTimersRef.current.delete(timerId);
        setSparkles((prev) => prev.filter((item) => item.id !== id));
      }, SPARKLE_LIFETIME_MS);

      sparkleTimersRef.current.add(timerId);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      sparkleTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      sparkleTimersRef.current.clear();
      setSparkles([]);
    };
  }, [settings.enabled, settings.cursorSparkles, prefersReducedMotion]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-testid="cinematic-effects-layer"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      {sparkles.map((sparkle) => (
        <span
          key={sparkle.id}
          data-testid="cursor-sparkle"
          className="ft-cursor-sparkle pixelated"
          style={{
            position: 'absolute',
            left: sparkle.x - sparkle.size / 2,
            top: sparkle.y - sparkle.size / 2,
            width: sparkle.size,
            height: sparkle.size,
            backgroundColor: sparkle.color,
          }}
        />
      ))}

      {activeEffects.map((effect) => {
        const spec = EFFECT_CATALOG[effect.type];
        if (spec.kind === 'strip') {
          return (
            <StripSpriteEffect
              key={effect.id}
              effect={effect}
              spec={spec}
              prefersReducedMotion={prefersReducedMotion}
            />
          );
        }
        if (spec.kind === 'grid') {
          return (
            <GridSpriteEffect
              key={effect.id}
              effect={effect}
              spec={spec}
              prefersReducedMotion={prefersReducedMotion}
            />
          );
        }
        return (
          <MoneyEffect
            key={effect.id}
            effect={effect}
            spec={spec}
            prefersReducedMotion={prefersReducedMotion}
          />
        );
      })}
    </div>,
    document.body,
  );
}
