import type { RetroSoundProfile } from '../../lib/retro-sounds';

export type CinematicEffectMode =
  | 'themed'
  | 'michael_bay'
  | 'scrooge_mcduck'
  | 'party_time';

export type ExplosionEffectType =
  | 'explosion'
  | 'explosion_big9'
  | 'explosion_blast15'
  | 'explosion_pixel15_cc0'
  | 'explosion_soluna_fire'
  | 'explosion_soluna_nova';

export type CinematicEffectType =
  | ExplosionEffectType
  | 'confetti'
  | 'fireworks'
  | 'coin_fountain'
  | 'cash_rain';

export const EXPLOSION_EFFECT_TYPES: readonly ExplosionEffectType[] = [
  'explosion',
  'explosion_big9',
  'explosion_blast15',
  'explosion_pixel15_cc0',
  'explosion_soluna_fire',
  'explosion_soluna_nova',
] as const;

export function isExplosionEffectType(
  type: CinematicEffectType,
): type is ExplosionEffectType {
  return (EXPLOSION_EFFECT_TYPES as readonly string[]).includes(type);
}

export interface SpriteStripSpec {
  kind: 'strip';
  src: string;
  frames: number;
  durationMs: number;
  sizePx: number;
  fullscreen?: boolean;
  aspectRatio?: number;
  pixelated: boolean;
  sound: RetroSoundProfile;
  shake: boolean;
}

export interface SpriteGridSpec {
  kind: 'grid';
  src: string;
  cols: number;
  rows: number;
  frames: number;
  durationMs: number;
  sizePx: number;
  fullscreen?: boolean;
  aspectRatio?: number;
  pixelated: boolean;
  sound: RetroSoundProfile;
  shake: boolean;
}

export interface MoneyEffectSpec {
  kind: 'money';
  variant: 'coin_fountain' | 'cash_rain';
  durationMs: number;
  sound: RetroSoundProfile;
  shake: boolean;
}

export type EffectSpec = SpriteStripSpec | SpriteGridSpec | MoneyEffectSpec;

export const COIN_SPRITE_SPEC = {
  src: '/effects/pixel-coin-20.png',
  frames: 20,
  frameSizePx: 16,
  renderSizePx: 32,
  spinDurationMs: 700,
} as const;

export const BILL_SPRITE_SRC = '/effects/pixel-bill.svg';

export const EFFECT_CATALOG: Record<CinematicEffectType, EffectSpec> = {
  explosion: {
    kind: 'strip',
    src: '/effects/pixel-explosion-12.png',
    frames: 12,
    durationMs: 780,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 1,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_big9: {
    kind: 'strip',
    src: '/effects/pixel-explosion-9.png',
    frames: 9,
    durationMs: 720,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 111 / 109,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_blast15: {
    kind: 'grid',
    src: '/effects/pixel-explosion-15.png',
    cols: 5,
    rows: 3,
    frames: 15,
    durationMs: 840,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 216 / 209,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_pixel15_cc0: {
    kind: 'strip',
    src: '/effects/pixel-explosion-15-cc0.png',
    frames: 15,
    durationMs: 820,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 1,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_soluna_fire: {
    kind: 'grid',
    src: '/effects/explosion-soluna-03.png',
    cols: 4,
    rows: 4,
    frames: 16,
    durationMs: 760,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 1,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_soluna_nova: {
    kind: 'grid',
    src: '/effects/explosion-soluna-21.png',
    cols: 4,
    rows: 4,
    frames: 16,
    durationMs: 800,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 1,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  confetti: {
    kind: 'grid',
    src: '/effects/pixel-confetti.png',
    cols: 8,
    rows: 8,
    frames: 59,
    durationMs: 1150,
    sizePx: 200,
    pixelated: false,
    sound: 'confetti',
    shake: false,
  },
  fireworks: {
    kind: 'grid',
    src: '/effects/pixel-fireworks.png',
    cols: 6,
    rows: 5,
    frames: 30,
    durationMs: 1050,
    sizePx: 220,
    pixelated: false,
    sound: 'fireworks',
    shake: false,
  },
  coin_fountain: {
    kind: 'money',
    variant: 'coin_fountain',
    durationMs: 1450,
    sound: 'coin',
    shake: false,
  },
  cash_rain: {
    kind: 'money',
    variant: 'cash_rain',
    durationMs: 2600,
    sound: 'kaching',
    shake: false,
  },
};
