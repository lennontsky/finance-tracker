// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CinematicEffectsProvider,
  useCinematicEffects,
} from '../../contexts/CinematicEffectsContext';
import { CinematicEffectsLayer } from './CinematicEffectsLayer';

vi.mock('../../lib/retro-sounds', () => ({
  playRetroSound: vi.fn(),
}));

function mockMatchMedia({
  reducedMotion = false,
  pointerFine = true,
}: {
  reducedMotion?: boolean;
  pointerFine?: boolean;
}) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches:
        query === '(prefers-reduced-motion: reduce)'
          ? reducedMotion
          : query === '(pointer: fine)'
          ? pointerFine
          : false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    })),
  });
}

function TestControls() {
  const { updateSettings, triggerEffect } = useCinematicEffects();
  return (
    <div>
      <button
        type="button"
        onClick={() => updateSettings({ enabled: true, cursorSparkles: true })}
      >
        enable
      </button>
      <button
        type="button"
        onClick={() => updateSettings({ enabled: true, mode: 'michael_bay' })}
      >
        enable-bay
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('explosion', { x: 100, y: 120 })}
      >
        boom
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('explosion_big9', { x: 100, y: 120 })}
      >
        boom9
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('explosion_blast15', { x: 100, y: 120 })}
      >
        boom15
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('confetti', { x: 200, y: 150 })}
      >
        confetti
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('fireworks', { x: 300, y: 180 })}
      >
        fireworks
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('coin_fountain', { x: 160, y: 200 })}
      >
        coins
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('cash_rain', { x: 160, y: 220 })}
      >
        cash
      </button>
    </div>
  );
}

describe('CinematicEffectsLayer', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockMatchMedia({ reducedMotion: false, pointerFine: true });

    let root = document.getElementById('root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'root';
      document.body.appendChild(root);
    }
  });

  afterEach(() => {
    cleanup();
    document.getElementById('root')?.classList.remove('ft-screen-shake');
    vi.useRealTimers();
  });

  it('renderiza portal fixo pointer-events-none e aria-hidden em document.body', () => {
    render(
      <CinematicEffectsProvider>
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    const layer = screen.getByTestId('cinematic-effects-layer');
    expect(layer.parentElement).toBe(document.body);
    expect(layer.className).toContain('pointer-events-none');
    expect(layer.getAttribute('aria-hidden')).toBe('true');
  });

  it('renderiza explosões strip (9 frames) e grid 2D (15 frames) em tela cheia com flash e screen shake', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.click(screen.getByText('boom9'));

    const blast9 = screen.getByTestId('cinematic-effect-explosion_big9');
    expect(blast9.getAttribute('data-effect-kind')).toBe('strip');
    expect(blast9.getAttribute('data-effect-category')).toBe('explosion');
    expect(Number.parseInt(blast9.style.width, 10)).toBeGreaterThanOrEqual(480);
    expect(blast9.querySelector('img')?.style.animation).toContain('steps(9, end)');
    expect(screen.getAllByTestId('cinematic-explosion-flash').length).toBeGreaterThanOrEqual(1);
    expect(document.getElementById('root')?.classList.contains('ft-screen-shake')).toBe(true);

    fireEvent.click(screen.getByText('boom15'));
    const blast15 = screen.getByTestId('cinematic-effect-explosion_blast15');
    expect(blast15.getAttribute('data-effect-kind')).toBe('grid');
    expect(blast15.getAttribute('data-effect-category')).toBe('explosion');
    expect(Number.parseInt(blast15.style.width, 10)).toBeGreaterThanOrEqual(480);

    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(document.getElementById('root')?.classList.contains('ft-screen-shake')).toBe(false);
  });

  it('no modo michael_bay renderiza uma explosão grande rotacionada por disparo', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable-bay'));
    fireEvent.click(screen.getByText('boom'));

    act(() => {
      vi.advanceTimersByTime(350);
    });

    const blasts = Array.from(
      document.body.querySelectorAll<HTMLElement>('[data-effect-category="explosion"]'),
    );
    expect(blasts).toHaveLength(1);
    expect(Number.parseInt(blasts[0].style.width, 10)).toBeGreaterThanOrEqual(480);
    expect(blasts[0].style.transform).toContain('rotate(');
  });

  it('renderiza grids 2D (confetti/fireworks) e efeitos de dinheiro (coin_fountain/cash_rain)', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.click(screen.getByText('confetti'));
    fireEvent.click(screen.getByText('fireworks'));
    fireEvent.click(screen.getByText('coins'));
    fireEvent.click(screen.getByText('cash'));

    expect(screen.getByTestId('cinematic-effect-confetti').getAttribute('data-effect-kind')).toBe(
      'grid',
    );
    expect(screen.getByTestId('cinematic-effect-fireworks').getAttribute('data-effect-kind')).toBe(
      'grid',
    );
    const coins = screen.getByTestId('cinematic-effect-coin_fountain');
    expect(coins.getAttribute('data-effect-kind')).toBe('money');
    expect(coins.querySelectorAll('[data-money-item]').length).toBeGreaterThanOrEqual(20);

    const cash = screen.getByTestId('cinematic-effect-cash_rain');
    expect(cash.getAttribute('data-effect-kind')).toBe('money');
    expect(cash.querySelectorAll('[data-money-item]').length).toBeGreaterThanOrEqual(40);
    expect(screen.getByTestId('cinematic-cash-flash')).toBeTruthy();
  });

  it('renderiza sparkles no cursor apenas quando pointer: fine e modo ativado', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.pointerMove(window, { clientX: 50, clientY: 50, pointerType: 'mouse' });
    expect(screen.queryAllByTestId('cursor-sparkle')).toHaveLength(0);

    fireEvent.click(screen.getByText('enable'));
    act(() => {
      vi.advanceTimersByTime(60);
    });
    const moveEvent = new MouseEvent('pointermove', { clientX: 120, clientY: 140 });
    Object.defineProperty(moveEvent, 'pointerType', { value: 'mouse' });
    fireEvent(window, moveEvent);
    const sparkles = screen.queryAllByTestId('cursor-sparkle');
    expect(sparkles.length).toBeGreaterThanOrEqual(1);
    expect(sparkles[0].style.left).not.toContain('NaN');
  });

  it('não renderiza sparkles sob prefers-reduced-motion ou pointer: coarse', () => {
    mockMatchMedia({ reducedMotion: true, pointerFine: true });
    const { unmount } = render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.pointerMove(window, { clientX: 120, clientY: 140, pointerType: 'mouse' });
    expect(screen.queryAllByTestId('cursor-sparkle')).toHaveLength(0);
    unmount();

    mockMatchMedia({ reducedMotion: false, pointerFine: false });
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.pointerMove(window, { clientX: 160, clientY: 180, pointerType: 'mouse' });
    expect(screen.queryAllByTestId('cursor-sparkle')).toHaveLength(0);
  });
});
