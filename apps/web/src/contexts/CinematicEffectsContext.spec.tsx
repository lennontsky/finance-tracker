// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as retroSounds from '../lib/retro-sounds';
import {
  EXPLOSION_EFFECT_TYPES,
  isExplosionEffectType,
} from '../components/effects/effect-catalog';
import {
  CINEMATIC_EFFECTS_STORAGE_KEY,
  CinematicEffectsProvider,
  DEFAULT_CINEMATIC_SETTINGS,
  useCinematicEffects,
} from './CinematicEffectsContext';

vi.mock('../lib/retro-sounds', () => ({
  playRetroSound: vi.fn(),
  __resetRetroSoundContextForTests: vi.fn(),
}));

function mockMatchMedia(prefersReduced: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? prefersReduced : false,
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

const wrapper = ({ children }: { children: ReactNode }) => (
  <CinematicEffectsProvider>{children}</CinematicEffectsProvider>
);

describe('CinematicEffectsContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockMatchMedia(false);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('usa defaults seguros quando não há nada salvo no localStorage', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });
    expect(result.current.settings).toEqual(DEFAULT_CINEMATIC_SETTINGS);
    expect(result.current.settings.enabled).toBe(false);
    expect(result.current.settings.mode).toBe('themed');
  });

  it('retorna no-op seguro fora do Provider', () => {
    const { result } = renderHook(() => useCinematicEffects());
    expect(result.current.settings.enabled).toBe(false);
    expect(() => result.current.triggerEffect('coin_fountain')).not.toThrow();
    expect(() => result.current.triggerCelebrationSalvo()).not.toThrow();
    expect(() => result.current.updateSettings({ enabled: true })).not.toThrow();
  });

  it('recupera de JSON corrompido no localStorage e persiste atualizações em ft:cinematic-effects:v1', () => {
    window.localStorage.setItem(CINEMATIC_EFFECTS_STORAGE_KEY, '{invalid-json');
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    expect(result.current.settings).toEqual(DEFAULT_CINEMATIC_SETTINGS);

    act(() => {
      result.current.updateSettings({
        enabled: true,
        mode: 'michael_bay',
        soundEnabled: false,
      });
    });

    const saved = JSON.parse(
      window.localStorage.getItem(CINEMATIC_EFFECTS_STORAGE_KEY) || '{}',
    );
    expect(saved).toEqual({
      enabled: true,
      mode: 'michael_bay',
      soundEnabled: false,
      screenShake: true,
      cursorSparkles: true,
    });
  });

  it('ignora triggerEffect quando desativado, exceto com { force: true }', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.triggerEffect('cash_rain', { x: 100, y: 200 });
    });
    expect(result.current.activeEffects).toHaveLength(0);
    expect(retroSounds.playRetroSound).not.toHaveBeenCalled();

    act(() => {
      result.current.triggerEffect('cash_rain', { x: 120, y: 240 }, { force: true });
    });
    expect(result.current.activeEffects).toHaveLength(1);
    expect(result.current.activeEffects[0]).toMatchObject({
      type: 'cash_rain',
      x: 120,
      y: 240,
    });
    expect(retroSounds.playRetroSound).toHaveBeenCalledWith('kaching');

    act(() => {
      vi.advanceTimersByTime(2800);
    });
    expect(result.current.activeEffects).toHaveLength(0);
  });

  it('no modo michael_bay transforma efeitos temáticos em uma explosão grande aleatória com rotação', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'michael_bay' });
    });

    act(() => {
      result.current.triggerEffect('cash_rain', { x: 50, y: 80 });
    });

    act(() => {
      vi.advanceTimersByTime(350);
    });

    expect(result.current.activeEffects).toHaveLength(1);
    expect(isExplosionEffectType(result.current.activeEffects[0].type)).toBe(true);
    expect(typeof result.current.activeEffects[0].rotationDeg).toBe('number');
    expect(result.current.shakeNonce).toBe(1);
  });

  it('alterna aleatoriamente entre os 6 estilos de explosão sem repetir consecutivamente', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    expect(EXPLOSION_EFFECT_TYPES).toHaveLength(6);

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'themed' });
    });

    for (let i = 0; i < 10; i++) {
      act(() => {
        result.current.triggerEffect('explosion', { x: 100, y: 100 });
      });
    }

    const types = result.current.activeEffects.map((fx) => fx.type);
    expect(types.every((t) => EXPLOSION_EFFECT_TYPES.includes(t as any))).toBe(true);
    for (let i = 1; i < types.length; i++) {
      expect(types[i]).not.toBe(types[i - 1]);
    }
  });

  it('no modo scrooge_mcduck dispara chuva de dinheiro e salvo com jackpot extra', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'scrooge_mcduck' });
    });

    act(() => {
      result.current.triggerEffect('explosion', { x: 100, y: 100 });
    });
    expect(result.current.activeEffects[0].type).toBe('cash_rain');

    act(() => {
      result.current.triggerCelebrationSalvo();
      vi.advanceTimersByTime(600);
    });

    const salvoTypes = result.current.activeEffects.map((fx) => fx.type);
    expect(salvoTypes).toContain('cash_rain');
    expect(salvoTypes).toContain('coin_fountain');
    expect(salvoTypes).toContain('fireworks');
  });

  it('no modo party_time alterna confete e fogos e dispara ambos no salvo', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'party_time' });
    });

    act(() => {
      result.current.triggerEffect('explosion', { x: 100, y: 100 });
      result.current.triggerEffect('cash_rain', { x: 120, y: 120 });
    });

    expect(result.current.activeEffects[0].type).toBe('confetti');
    expect(result.current.activeEffects[1].type).toBe('fireworks');

    act(() => {
      result.current.triggerCelebrationSalvo();
      vi.advanceTimersByTime(300);
    });

    const salvoTypes = result.current.activeEffects.map((fx) => fx.type);
    expect(salvoTypes).toContain('fireworks');
    expect(salvoTypes).toContain('confetti');
  });

  it('no modo michael_bay respeita prefers-reduced-motion evitando explosões extras', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'michael_bay' });
    });

    act(() => {
      result.current.triggerEffect('confetti', { x: 100, y: 100 });
    });

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(result.current.activeEffects).toHaveLength(1);
    expect(isExplosionEffectType(result.current.activeEffects[0].type)).toBe(true);
    expect(result.current.shakeNonce).toBe(0);
  });

  it('dispara salva de fogos escalonada e limpa timers ao desmontar', () => {
    const { result, unmount } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'themed' });
    });

    act(() => {
      result.current.triggerCelebrationSalvo();
    });

    expect(result.current.activeEffects).toHaveLength(1);
    expect(result.current.activeEffects[0].type).toBe('fireworks');

    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(result.current.activeEffects.length).toBeGreaterThanOrEqual(3);

    unmount();
    expect(() => vi.runAllTimers()).not.toThrow();
  });

  it('em modo michael_bay a salva vira chuva de explosões', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'michael_bay' });
    });

    act(() => {
      result.current.triggerCelebrationSalvo();
    });

    expect(result.current.activeEffects).toHaveLength(1);
    expect(isExplosionEffectType(result.current.activeEffects[0].type)).toBe(true);
  });

  it('respeita prefers-reduced-motion: desativa screen shake e colapsa salva para 1 efeito', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    expect(result.current.prefersReducedMotion).toBe(true);

    act(() => {
      result.current.updateSettings({ enabled: true, screenShake: true });
    });

    act(() => {
      result.current.triggerEffect('explosion', { x: 100, y: 100 });
    });
    expect(result.current.shakeNonce).toBe(0);

    act(() => {
      result.current.triggerCelebrationSalvo();
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });

    const fireworks = result.current.activeEffects.filter((fx) => fx.type === 'fireworks');
    expect(fireworks).toHaveLength(1);
  });
});
