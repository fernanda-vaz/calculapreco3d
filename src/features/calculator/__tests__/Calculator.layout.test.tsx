// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { draftFromPiece, evaluatePiece } from '@/forms/pieceDraft';
import { formatBRL } from '@/domain/format';
import { PRINTERS } from '@/domain/printers';
import type { Piece } from '@/domain/types';
import { appStore } from '@/store/useAppStore';
import { Calculator } from '@/features/calculator/Calculator';
import styles from '@/features/calculator/calculator.module.css';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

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
    const result = evaluatePiece(draftFromPiece(saved), params, channels);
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

describe('Nova peça', () => {
  const savedPiece: Piece = {
    id: 'topper', name: 'Topper de bolo', printHours: 1.5, netWeightG: 35, colorSwaps: 3, postProcessMin: 15,
    filamentPricePerKg: 130, margin: 0.4, taxRate: 0, updatedAt: '2026-11-30T12:00:00.000Z',
    extras: [{ extraId: 'ima-neodimio', quantity: 2, unitCost: 1 }],
  };

  it('clears only the piece fields and keeps the saved configuration', async () => {
    const user = userEvent.setup();
    const params = appStore.getState().params;
    const channels = appStore.getState().channels;
    render(<Calculator />);
    await user.type(screen.getByRole('textbox', { name: 'Nome da peça' }), 'Topper de bolo');
    await user.type(screen.getByRole('textbox', { name: 'Tempo de impressão' }), '1,5');
    await user.type(screen.getByRole('textbox', { name: 'Peso líquido' }), '35');
    await user.click(screen.getByRole('button', { name: 'Aumentar trocas de cor' }));
    const margin = screen.getByRole('textbox', { name: 'Lucro desejado (%)' });
    await user.clear(margin);
    await user.type(margin, '45');
    await user.click(screen.getByRole('button', { name: 'Salvar peça' }));
    expect(appStore.getState().pieces).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Nova peça' }));

    expect(screen.getByRole('textbox', { name: 'Nome da peça' })).toHaveProperty('value', '');
    expect(screen.getByRole('textbox', { name: 'Tempo de impressão' })).toHaveProperty('value', '');
    expect(screen.getByRole('textbox', { name: 'Peso líquido' })).toHaveProperty('value', '');
    expect(screen.getByRole('status').textContent).toBe('0');
    expect(screen.getByRole('textbox', { name: 'Lucro desejado (%)' })).toHaveProperty('value', '30');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Nome da peça' }));
    expect(appStore.getState().params).toBe(params);
    expect(appStore.getState().channels).toBe(channels);
    expect(appStore.getState().pieces).toHaveLength(1);
  });

  it('leaves a piece opened from Peças for a blank calculator', async () => {
    const user = userEvent.setup();
    appStore.setState({ pieces: [savedPiece] });
    render(<Calculator initialPiece={savedPiece} />);
    expect(screen.getByRole('textbox', { name: 'Nome da peça' })).toHaveProperty('value', 'Topper de bolo');

    await user.click(screen.getByRole('button', { name: 'Nova peça' }));

    expect(push).toHaveBeenCalledWith('/');
    expect(screen.getByRole('textbox', { name: 'Tempo de impressão' })).toHaveProperty('value', '');
    expect(appStore.getState().pieces).toEqual([savedPiece]);
  });
});
