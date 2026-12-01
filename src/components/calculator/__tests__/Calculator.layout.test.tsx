// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { draftFromPiece, evaluatePiece } from '../../../domain/calculator';
import { formatBRL } from '../../../domain/format';
import { PRINTERS } from '../../../domain/printers';
import type { Piece } from '../../../domain/types';
import { appStore } from '../../../store/useAppStore';
import { Calculator } from '../Calculator';
import styles from '../calculator.module.css';

const initialState = appStore.getState();

beforeEach(() => {
  appStore.setState({
    params: {
      ...initialState.params,
      energyPricePerKwh: 0.9,
      printerId: PRINTERS[0].id,
      printerCost: 2000,
      printerLifeHours: 5000,
      filamentPricePerKg: 120,
      purgePerColorSwapG: 0,
      laborRatePerHour: 20,
    },
  });
});

afterEach(() => {
  cleanup();
  appStore.setState(initialState, true);
});

describe('Calculator layout', () => {
  it('keeps the inputs in the fields column and every result in the results column, in reading order', async () => {
    const user = userEvent.setup();
    const { container } = render(<Calculator />);
    const main = screen.getByRole('main');
    const fields = container.querySelector(`.${styles.fields}`);
    const results = container.querySelector(`.${styles.results}`);

    expect(main.className).toContain(styles.split);
    expect(fields?.parentElement).toBe(main);
    expect(results?.parentElement).toBe(main);
    expect(fields!.compareDocumentPosition(results!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.type(screen.getByRole('textbox', { name: /Tempo de impressão/ }), '2');
    await user.type(screen.getByRole('textbox', { name: /Peso líquido/ }), '35');

    for (const title of ['Dados da peça', 'Materiais extras']) {
      expect(fields!.contains(screen.getByRole('heading', { name: new RegExp(title) }))).toBe(true);
    }
    for (const title of ['Preço indicado', 'Preços por canal', 'Simular preço', 'Custo da peça']) {
      expect(results!.contains(screen.getByRole('heading', { name: new RegExp(title) }))).toBe(true);
    }
    expect(results!.contains(screen.getByText('Imposto sobre a venda não considerado neste cálculo'))).toBe(true);
    expect(main.contains(screen.getByRole('heading', { level: 1 }))).toBe(true);
    expect(fields!.contains(screen.getByRole('heading', { level: 1 }))).toBe(false);
  });
});

describe('Calculator tax (RN-14)', () => {
  const taxNotice = 'Imposto sobre a venda não considerado neste cálculo';
  const saved: Piece = {
    id: 'topper', name: 'Topper de bolo', printHours: 1.5, netWeightG: 35, colorSwaps: 3, postProcessMin: 15,
    margin: 0.3, taxRate: 0.06, preferredChannelId: 'mercado-livre-classico', updatedAt: '2026-11-30T12:00:00.000Z', extras: [],
  };

  function indicatedPrice() {
    const { params, channels } = appStore.getState();
    const result = evaluatePiece(draftFromPiece(saved), params, PRINTERS, channels);
    const quote = result.status === 'ready' ? result.quotes[0].indicated : undefined;
    if (quote?.status !== 'available') throw new Error('expected a quote');
    return formatBRL(quote.price);
  }

  it('prices a saved piece with the current tax of the parameters and keeps it printable', () => {
    appStore.setState({ pieces: [saved] });
    render(<Calculator initialPiece={saved} />);
    const row = () => within(screen.getByRole('button', { name: /Mercado Livre Clássico/ }));

    // The piece recorded 6%, but the parameters say 0%.
    const untaxed = indicatedPrice();
    expect(screen.getByText(taxNotice)).toBeDefined();
    expect(row().getByText(untaxed)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Imprimir esta peça' })).toBeDefined();

    act(() => appStore.getState().updateParams({ defaultTaxRate: 0.06 }));
    const taxed = indicatedPrice();
    expect(taxed).not.toBe(untaxed);
    expect(screen.queryByText(taxNotice)).toBeNull();
    expect(row().getByText(taxed)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Imprimir esta peça' })).toBeDefined();
  });
});
