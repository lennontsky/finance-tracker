import {
  Banknote,
  Clapperboard,
  Flame,
  Monitor,
  PartyPopper,
  Sparkles,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { useCinematicEffects } from '../../contexts/CinematicEffectsContext';
import type { CinematicEffectMode } from './effect-catalog';

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  badge?: string;
  icon: typeof Sparkles;
  onToggle: () => void;
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  disabled = false,
  badge,
  icon: Icon,
  onToggle,
}: ToggleRowProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50 ${
        disabled ? 'opacity-60' : ''
      }`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <label
              htmlFor={id}
              className="cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              {label}
            </label>
            {badge && (
              <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                {badge}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{description}</p>
        </div>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed ${
          checked ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

const MODE_OPTIONS: Array<{
  value: CinematicEffectMode;
  title: string;
  description: string;
  icon: typeof Sparkles;
  iconClass: string;
}> = [
  {
    value: 'themed',
    title: 'Temático',
    description:
      'Explosões nas contas/dívidas, moedas nas receitas, chuva de dinheiro na retirada PJ → PF, confete em importações e fogos nas grandes conquistas.',
    icon: Sparkles,
    iconClass: 'text-emerald-500',
  },
  {
    value: 'michael_bay',
    title: 'Michael Bay Total 💥',
    description:
      '1 explosão gigante em tela cheia (6 estilos aleatórios + rotação) em toda conquista e chuva de explosões nos grandes marcos.',
    icon: Flame,
    iconClass: 'text-amber-500',
  },
  {
    value: 'scrooge_mcduck',
    title: 'Tio Patinhas Total 💸',
    description:
      'Chuva de notas pixel art e moedas giratórias em todas as conquistas (com jackpot extra nos grandes marcos).',
    icon: Banknote,
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    value: 'party_time',
    title: 'Festa / Ano Novo Total 🎆',
    description:
      'Confete e fogos de artifício coloridos em todas as conquistas do dia a dia.',
    icon: PartyPopper,
    iconClass: 'text-violet-500',
  },
];

export function CinematicEffectsSettingsCard() {
  const {
    settings,
    prefersReducedMotion,
    updateSettings,
    triggerEffect,
    triggerCelebrationSalvo,
  } = useCinematicEffects();

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="shrink-0 rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Clapperboard className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                🎬 Efeitos Cinematográficos
              </h2>
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                Easter Egg
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Celebre contas pagas, receitas, retiradas PJ → PF e dívidas quitadas com explosões pixel art, dinheirinho, fogos e sons retrô 100% locais. Salvo apenas neste navegador (<code>localStorage</code>).
            </p>
          </div>
        </div>

        <button
          id="cinematic-effects-enabled"
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          aria-label="Ativar Efeitos Cinematográficos"
          onClick={() => updateSettings({ enabled: !settings.enabled })}
          className={`relative mt-1 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            settings.enabled
              ? 'bg-emerald-600 dark:bg-emerald-500'
              : 'bg-slate-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
              settings.enabled ? 'translate-x-5' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Seletor de Modo */}
      <div className={`mt-4 space-y-2 ${settings.enabled ? '' : 'opacity-60'}`}>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Estilo Visual
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {MODE_OPTIONS.map((option) => {
            const isSelected = settings.mode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                disabled={!settings.enabled}
                onClick={() => updateSettings({ mode: option.value })}
                className={`rounded-xl border p-3 text-left transition-all disabled:cursor-not-allowed ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{option.title}</span>
                  <option.icon className={`h-4 w-4 shrink-0 ${option.iconClass}`} />
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-toggles */}
      <div className="mt-4 space-y-2">
        <ToggleRow
          id="cinematic-cursor-sparkles"
          label="Brilho pixel art no cursor ✨"
          description="Rastro sutil de partículas acompanhando o mouse no computador."
          badge="Desktop"
          icon={Monitor}
          checked={settings.cursorSparkles}
          disabled={!settings.enabled}
          onToggle={() =>
            updateSettings({ cursorSparkles: !settings.cursorSparkles })
          }
        />

        <ToggleRow
          id="cinematic-screen-shake"
          label="Screen shake"
          description="Tremor rápido de tela (~300ms) durante explosões cinematográficas."
          icon={Vibrate}
          checked={settings.screenShake}
          disabled={!settings.enabled}
          onToggle={() => updateSettings({ screenShake: !settings.screenShake })}
        />

        <ToggleRow
          id="cinematic-sound-enabled"
          label="Som retrô 🔊"
          description="Efeitos sonoros 8-bit (explosão, moeda e ka-ching) sintetizados localmente via Web Audio API."
          icon={Volume2}
          checked={settings.soundEnabled}
          disabled={!settings.enabled}
          onToggle={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
        />
      </div>

      {prefersReducedMotion && (
        <div
          role="note"
          className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
        >
          Acessibilidade ativa: a preferência <code>prefers-reduced-motion: reduce</code> do sistema está ligada, então screen shake e rastro contínuo do cursor são desativados automaticamente.
        </div>
      )}

      {/* Botões de Preview */}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={(e) => triggerEffect('explosion', e, { force: true })}
        >
          Testar Explosão 💥
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={(e) => triggerEffect('cash_rain', e, { force: true })}
        >
          Testar Dinheirinho 💸
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => triggerCelebrationSalvo({ force: true })}
        >
          Testar Fogos 🎆
        </Button>
      </div>

      {/* Créditos & Assets Open Source */}
      <div className="mt-4 rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
        <p className="font-semibold text-slate-700 dark:text-slate-200">
          Créditos &amp; Assets Open Source
        </p>
        <ul className="mt-1.5 space-y-1 leading-relaxed">
          <li>
            <strong>Pixel Explosion (12 Frames)</strong> por{' '}
            <strong>Joshua &ldquo;JRob774&rdquo; Robertson (JROB774)</strong> (
            <a
              href="https://opengameart.org/content/pixel-explosion-12-frames"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline dark:text-emerald-400"
            >
              OpenGameArt
            </a>
            , licença <strong>CC-BY 3.0</strong>).
          </li>
          <li>
            <strong>2d Pixel Explosion (15 &amp; 9 Frames)</strong> por{' '}
            <strong>Justin Dalessandro (ColdOneK)</strong> (
            <a
              href="https://opengameart.org/content/2d-pixel-explosion"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline dark:text-emerald-400"
            >
              15 frames
            </a>
            {' · '}
            <a
              href="https://opengameart.org/content/2d-pixel-explosion-9-frames"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline dark:text-emerald-400"
            >
              9 frames
            </a>
            , licença <strong>CC-BY 4.0</strong>).
          </li>
          <li>
            <strong>Pixel Explosion (15 Frames)</strong> por <strong>CptDrunkBear</strong> (
            <a
              href="https://opengameart.org/content/pixel-explosion"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline dark:text-emerald-400"
            >
              OpenGameArt
            </a>
            , licença <strong>CC0 1.0</strong>).
          </li>
          <li>
            <strong>Explosion Effects (Explosion03 &amp; Explosion21)</strong> por{' '}
            <strong>Soluna Software</strong> (
            <a
              href="https://opengameart.org/content/explosion-effects-and-more"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline dark:text-emerald-400"
            >
              OpenGameArt
            </a>
            , licença <strong>CC0 1.0</strong>).
          </li>
          <li>
            <strong>16x16 Coin Animated</strong> por <strong>blaze_xcvi</strong> (
            <a
              href="https://opengameart.org/content/16x16-coin-animated"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline dark:text-emerald-400"
            >
              OpenGameArt
            </a>
            , licença <strong>CC0 1.0</strong>).
          </li>
          <li>
            <strong>Confetti Effect Spritesheet</strong> &amp;{' '}
            <strong>Fireworks Effect Spritesheet</strong> por <strong>jellyfizh</strong> (
            <a
              href="https://opengameart.org/content/confetti-effect-spritesheet"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Confetti
            </a>
            {' · '}
            <a
              href="https://opengameart.org/content/fireworks-effect-spritesheet"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Fireworks
            </a>
            , licença <strong>CC0 1.0</strong>).
          </li>
          <li>
            <strong>Pixel Banknote SVG</strong> — asset pixel art autoral do projeto (licença{' '}
            <strong>MIT / CC0 1.0</strong>).
          </li>
        </ul>
      </div>
    </Card>
  );
}
