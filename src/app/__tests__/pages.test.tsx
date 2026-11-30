// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PRINTERS } from '../../domain/printers';
import type { Piece } from '../../domain/types';
import { appStore } from '../../store/useAppStore';
import ParamsPage from '../parametros/page';
import PiecesPage from '../pecas/page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const initialState = appStore.getState();
const filledParams = {
  ...initialState.params,
  stateUf: 'DF',
  energyPricePerKwh: 0.8343,
  printerId: PRINTERS[0].id,
  printerCost: 2000,
  printerLifeHours: 5000,
  filamentPricePerKg: 120,
  purgePerColorSwapG: 0,
  laborRatePerHour: 20,
};
const piece: Piece = {
  id: 'topper', name: 'Topper de bolo', printHours: 1.5, netWeightG: 35, colorSwaps: 3, postProcessMin: 15,
  margin: 0.3, taxRate: 0, updatedAt: '2026-11-30T12:00:00.000Z', extras: [],
};

beforeAll(() => {
  // jsdom may not implement the modal dialog API the BottomSheet relies on.
  const dialog = HTMLDialogElement.prototype;
  dialog.showModal ??= function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
  dialog.close ??= function close(this: HTMLDialogElement) { this.removeAttribute('open'); };
});

afterEach(() => {
  cleanup();
  appStore.setState(initialState, true);
});

describe('Parâmetros: energy tariff', () => {
  const catalogNote = /Média do estado sem impostos \(ANEEL, nov\/2026\)/;

  it('describes the catalog value with its reference date only while the value comes from the catalog', async () => {
    const user = userEvent.setup();
    appStore.setState({ params: filledParams });
    render(<ParamsPage />);
    const field = screen.getByRole('textbox', { name: 'Preço da energia' });
    const restore = screen.getByRole('button', { name: 'Restaurar tarifa do catálogo' });

    expect(field).toHaveProperty('value', '0,8343');
    expect(screen.getByText(catalogNote)).toBeDefined();
    expect(screen.queryByText('Tarifa alterada')).toBeNull();
    expect(restore).toHaveProperty('disabled', true);

    await user.clear(field);
    await user.type(field, '1,05');
    expect(screen.queryByText(catalogNote)).toBeNull();
    expect(screen.getByText('Tarifa alterada')).toBeDefined();
    expect(screen.getByText(/Valor alterado por você/)).toBeDefined();

    await user.click(restore);
    expect(field).toHaveProperty('value', '0,8343');
    expect(screen.getByText(catalogNote)).toBeDefined();
    expect(screen.queryByText('Tarifa alterada')).toBeNull();
  });

  it('keeps the mark for a saved edited value and drops the catalog note for a manual tariff', () => {
    appStore.setState({ params: { ...filledParams, energyPricePerKwh: 1.05, energyPriceEdited: true } });
    render(<ParamsPage />);
    expect(screen.getByText('Tarifa alterada')).toBeDefined();
    expect(screen.queryByText(catalogNote)).toBeNull();
    cleanup();

    appStore.setState({ params: { ...filledParams, stateUf: null, energyPricePerKwh: 1.05, energyPriceEdited: true } });
    render(<ParamsPage />);
    expect(screen.queryByText(catalogNote)).toBeNull();
    expect(screen.queryByText('Tarifa alterada')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Restaurar tarifa do catálogo' })).toBeNull();
  });
});

describe('Parâmetros: invalid values', () => {
  it('moves focus to the first invalid field and explains it, without saving', async () => {
    const user = userEvent.setup();
    appStore.setState({ params: filledParams });
    render(<ParamsPage />);
    const cost = screen.getByRole('textbox', { name: 'Custo da impressora' });
    const life = screen.getByRole('textbox', { name: 'Vida útil' });
    await user.clear(cost);
    await user.type(cost, 'abc');
    await user.clear(life);
    await user.type(life, '0');
    await user.click(screen.getByRole('button', { name: 'Salvar parâmetros' }));

    expect(document.activeElement).toBe(cost);
    expect(cost.getAttribute('aria-invalid')).toBe('true');
    const error = document.getElementById(cost.getAttribute('aria-describedby')!.split(' ').at(-1)!);
    expect(error?.textContent).toBe('Informe um número válido.');
    expect(error?.parentElement?.getAttribute('aria-live')).toBe('polite');
    expect(life.getAttribute('aria-invalid')).toBe('true');
    expect(appStore.getState().params.printerCost).toBe(2000);
  });
});

describe('Peças: keyboard focus', () => {
  it('returns focus to the page title after a piece is deleted', async () => {
    const user = userEvent.setup();
    appStore.setState({ params: filledParams, pieces: [piece, { ...piece, id: 'copy', name: 'Cubo' }] });
    render(<PiecesPage />);
    await user.click(screen.getByRole('button', { name: 'Excluir Topper de bolo' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar exclusão' }));

    expect(appStore.getState().pieces.map(({ id }) => id)).toEqual(['copy']);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Peças' }));
  });
});

describe('Peças: incomplete parameters', () => {
  it('shows the same notice and shortcut as the Calcular screen instead of only "Preço indisponível"', () => {
    appStore.setState({ pieces: [piece] });
    render(<PiecesPage />);
    const notice = screen.getByText(/Preencha os parâmetros de impressão para ver os preços/);
    expect(within(notice).getByRole('link', { name: 'Configurar parâmetros' }).getAttribute('href')).toBe('/parametros');
    expect(screen.getByText('Preço indisponível')).toBeDefined();
  });

  it('shows the price and no notice once the parameters are filled', () => {
    appStore.setState({ params: filledParams, pieces: [piece] });
    render(<PiecesPage />);
    expect(screen.queryByText(/Preencha os parâmetros de impressão/)).toBeNull();
    expect(screen.queryByText('Preço indisponível')).toBeNull();
    expect(screen.getByText(/^R\$ \d+,90$/)).toBeDefined();
  });
});
