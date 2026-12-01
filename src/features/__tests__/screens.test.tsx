// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PRINTERS } from '@/domain/printers';
import type { Piece } from '@/domain/types';
import { appStore } from '@/store/useAppStore';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import { PiecesScreen } from '@/features/pieces/PiecesScreen';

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
    render(<SettingsScreen />);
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
    render(<SettingsScreen />);
    expect(screen.getByText('Tarifa alterada')).toBeDefined();
    expect(screen.queryByText(catalogNote)).toBeNull();
    cleanup();

    appStore.setState({ params: { ...filledParams, stateUf: null, energyPricePerKwh: 1.05, energyPriceEdited: true } });
    render(<SettingsScreen />);
    expect(screen.queryByText(catalogNote)).toBeNull();
    expect(screen.queryByText('Tarifa alterada')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Restaurar tarifa do catálogo' })).toBeNull();
  });
});

describe('Parâmetros: saving', () => {
  it('saves each valid value as it is typed, with no save button', async () => {
    const user = userEvent.setup();
    render(<SettingsScreen />);
    expect(screen.queryByRole('button', { name: 'Salvar parâmetros' })).toBeNull();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Estado' }), 'DF');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Impressora' }), PRINTERS[0].id);
    await user.type(screen.getByRole('textbox', { name: 'Custo da impressora' }), '4.249,00');
    await user.type(screen.getByRole('textbox', { name: 'Taxa de falha' }), '{Backspace}8');

    expect(appStore.getState().params).toMatchObject({
      stateUf: 'DF', energyPricePerKwh: 0.8343, energyPriceEdited: false,
      printerId: PRINTERS[0].id, printerCost: 4249, failureRate: 0.08,
    });
  });

  it('keeps the saved values after leaving the page and coming back', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<SettingsScreen />);
    await user.type(screen.getByRole('textbox', { name: 'Vida útil' }), '5000');
    unmount();

    render(<SettingsScreen />);
    expect(screen.getByRole('textbox', { name: 'Vida útil' })).toHaveProperty('value', '5000');
  });

  it('shows the value in the app format once the field loses focus', async () => {
    const user = userEvent.setup();
    render(<SettingsScreen />);
    const cost = screen.getByRole('textbox', { name: 'Custo da impressora' });
    await user.type(cost, '4.249,00');
    await user.tab();
    expect(cost).toHaveProperty('value', '4249');
  });

  it('flags an invalid value and keeps the last valid one saved', async () => {
    const user = userEvent.setup();
    appStore.setState({ params: filledParams });
    render(<SettingsScreen />);
    const cost = screen.getByRole('textbox', { name: 'Custo da impressora' });
    const life = screen.getByRole('textbox', { name: 'Vida útil' });
    await user.clear(cost);
    await user.type(cost, 'abc');
    // Replacing the whole value at once leaves the last valid value saved.
    await user.tripleClick(life);
    await user.keyboard('0');

    expect(cost.getAttribute('aria-invalid')).toBe('true');
    const error = document.getElementById(cost.getAttribute('aria-describedby')!.split(' ').at(-1)!);
    expect(error?.textContent).toBe('Informe um número válido.');
    expect(error?.parentElement?.getAttribute('aria-live')).toBe('polite');
    expect(life.getAttribute('aria-invalid')).toBe('true');
    expect(appStore.getState().params).toMatchObject({ printerCost: null, printerLifeHours: 5000 });
  });

  it('keeps the typed tariff when switching to a manual tariff', async () => {
    const user = userEvent.setup();
    appStore.setState({ params: filledParams });
    render(<SettingsScreen />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Estado' }), 'sem-estado');
    expect(appStore.getState().params).toMatchObject({ stateUf: null, energyPricePerKwh: 0.8343, energyPriceEdited: false });
    expect(screen.getByRole('combobox', { name: 'Estado' })).toHaveProperty('value', 'sem-estado');
  });
});

describe('Peças: keyboard focus', () => {
  it('returns focus to the page title after a piece is deleted', async () => {
    const user = userEvent.setup();
    appStore.setState({ params: filledParams, pieces: [piece, { ...piece, id: 'copy', name: 'Cubo' }] });
    render(<PiecesScreen />);
    await user.click(screen.getByRole('button', { name: 'Excluir Topper de bolo' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar exclusão' }));

    expect(appStore.getState().pieces.map(({ id }) => id)).toEqual(['copy']);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Peças' }));
  });
});

describe('Peças: incomplete parameters', () => {
  it('shows the same notice and shortcut as the Calcular screen instead of only "Preço indisponível"', () => {
    appStore.setState({ pieces: [piece] });
    render(<PiecesScreen />);
    const notice = screen.getByText(/Preencha os parâmetros de impressão para ver os preços/);
    expect(within(notice).getByRole('link', { name: 'Configurar parâmetros' }).getAttribute('href')).toBe('/parametros');
    expect(screen.getByText('Preço indisponível')).toBeDefined();
  });

  it('shows the price and no notice once the parameters are filled', () => {
    appStore.setState({ params: filledParams, pieces: [piece] });
    render(<PiecesScreen />);
    expect(screen.queryByText(/Preencha os parâmetros de impressão/)).toBeNull();
    expect(screen.queryByText('Preço indisponível')).toBeNull();
    expect(screen.getByText(/^R\$ \d+,90$/)).toBeDefined();
  });
});
