// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CinematicEffectsProvider } from '../../contexts/CinematicEffectsContext';
import { CinematicEffectsLayer } from './CinematicEffectsLayer';
import { CinematicEffectsSettingsCard } from './CinematicEffectsSettingsCard';

vi.mock('../../lib/retro-sounds', () => ({
  playRetroSound: vi.fn(),
}));

describe('CinematicEffectsSettingsCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('inicia desativado por padrão, permite alternar modo/toggles e exibe créditos open source', () => {
    render(
      <CinematicEffectsProvider>
        <CinematicEffectsSettingsCard />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    const mainSwitch = screen.getByRole('switch', { name: 'Ativar Efeitos Cinematográficos' });
    expect(mainSwitch).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(mainSwitch);
    expect(mainSwitch).toHaveAttribute('aria-checked', 'true');

    const michaelBayBtn = screen.getByRole('button', { name: /Michael Bay Total/i });
    const scroogeBtn = screen.getByRole('button', { name: /Tio Patinhas Total/i });
    const partyBtn = screen.getByRole('button', { name: /Festa \/ Ano Novo Total/i });

    fireEvent.click(michaelBayBtn);
    expect(michaelBayBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(scroogeBtn);
    expect(scroogeBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(partyBtn);
    expect(partyBtn).toHaveAttribute('aria-pressed', 'true');

    expect(screen.getByText(/JROB774/i)).toBeInTheDocument();
    expect(screen.getByText(/ColdOneK/i)).toBeInTheDocument();
    expect(screen.getByText(/CptDrunkBear/i)).toBeInTheDocument();
    expect(screen.getByText(/Soluna Software/i)).toBeInTheDocument();
    expect(screen.getByText(/blaze_xcvi/i)).toBeInTheDocument();
    expect(screen.getByText(/jellyfizh/i)).toBeInTheDocument();
  });

  it('exibe e dispara os 3 botões de preview mesmo com o modo principal desativado', () => {
    render(
      <CinematicEffectsProvider>
        <CinematicEffectsSettingsCard />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Testar Explosão/i }));
    fireEvent.click(screen.getByRole('button', { name: /Testar Dinheirinho/i }));
    fireEvent.click(screen.getByRole('button', { name: /Testar Fogos/i }));

    expect(
      document.body.querySelector('[data-effect-category="explosion"]'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('cinematic-effect-cash_rain')).toBeInTheDocument();
    expect(screen.getByTestId('cinematic-effect-fireworks')).toBeInTheDocument();
  });
});
