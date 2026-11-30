// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { useSearchParams } from 'next/navigation';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { draftFromPiece, evaluatePiece } from '../../../domain/calculator';
import { DEFAULT_CHANNELS, DEFAULT_PARAMS } from '../../../domain/defaults';
import { formatBRL, formatPercent } from '../../../domain/format';
import { PRINTERS } from '../../../domain/printers';
import { buildPriceReport } from '../../../domain/report';
import type { Params, Piece } from '../../../domain/types';
import { appStore } from '../../../store/useAppStore';
import { PrintLink } from '../PrintLink';
import { PrintReport } from '../PrintReport';
import { ReportRoute } from '../ReportRoute';

vi.mock('next/navigation', () => ({ useSearchParams: vi.fn() }));

const params: Params = {
  ...DEFAULT_PARAMS,
  printerId: 'outra',
  customPowerW: 350,
  energyPricePerKwh: 0.8,
  printerCost: 4249,
  printerLifeHours: 5000,
  filamentPricePerKg: 120,
  purgePerColorSwapG: 5,
  laborRatePerHour: 25,
  failureRate: 0.12,
};

const topper: Piece = {
  id: 'topper',
  name: 'Topper de bolo',
  printHours: 1.5,
  netWeightG: 35,
  colorSwaps: 3,
  postProcessMin: 15,
  margin: 0.3,
  taxRate: 0,
  preferredChannelId: 'mercado-livre-classico',
  updatedAt: '2026-11-30T12:00:00.000Z',
  extras: [{ extraId: 'ima-neodimio', quantity: 2, unitCost: 1 }],
};

const issuedAt = new Date(2026, 10, 30, 12);
const taxNotice = 'Imposto sobre a venda não considerado neste cálculo';

function renderReport(source: { params: Params; pieces: Piece[] }, pieceId?: string) {
  return render(<PrintReport report={buildPriceReport({ ...source, channels: DEFAULT_CHANNELS }, pieceId)} issuedAt={issuedAt} />);
}

afterEach(cleanup);

describe('PrintReport', () => {
  it('prints the Topper de bolo of section 4.6 with the default channels', () => {
    const piece = { ...topper, extras: [] };
    renderReport({ params, pieces: [piece] });

    expect(screen.getByRole('heading', { level: 1, name: 'Relatório de preços' })).toBeDefined();
    expect(screen.getByText('Calcula preço 3D')).toBeDefined();
    expect(screen.getByText('30 de novembro de 2026')).toBeDefined();

    const card = within(screen.getByRole('region', { name: 'Topper de bolo' }));
    expect(card.getByText('Preço indicado').parentElement?.textContent).toContain('R$ 39,90');
    expect(card.getByText('Preço indicado').parentElement?.textContent).toContain('Preço exato R$ 39,13');
    expect(card.getByText('Preço mínimo').parentElement?.textContent).toContain('R$ 29,90');
    expect(card.getByText('Sem materiais extras.')).toBeDefined();

    const costs = within(card.getByRole('table', { name: 'Composição do custo' }));
    expect(within(costs.getByRole('row', { name: /Custo total/ })).getByText('R$ 15,85')).toBeDefined();

    const channels = within(card.getByRole('table', { name: 'Preços por canal' }));
    expect(channels.getAllByRole('columnheader').map((cell) => cell.textContent))
      .toEqual(['Canal', 'Mínimo', 'Indicado', 'Lucro', 'Margem real']);
    const row = within(channels.getByRole('row', { name: /Mercado Livre Clássico/ }));
    expect(row.getAllByRole('cell').slice(0, 2).map((cell) => cell.textContent)).toEqual(['R$ 29,90', 'R$ 39,90']);
  });

  it('shows in every channel row the values evaluatePiece gives the Calcular screen', () => {
    renderReport({ params, pieces: [topper] });
    const result = evaluatePiece(draftFromPiece(topper), params, PRINTERS, DEFAULT_CHANNELS);
    if (result.status !== 'ready') throw new Error('expected a calculation');

    const card = within(screen.getByRole('region', { name: 'Topper de bolo' }));
    const rows = within(card.getByRole('table', { name: 'Preços por canal' })).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(DEFAULT_CHANNELS.length);
    result.quotes.forEach(({ channel, minimum, indicated }, index) => {
      if (minimum.status !== 'available' || indicated.status !== 'available') throw new Error('expected a quote');
      expect(within(rows[index]).getByRole('rowheader').textContent).toContain(channel.name);
      expect(within(rows[index]).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
        formatBRL(minimum.price), formatBRL(indicated.price), formatBRL(indicated.profit), formatPercent(indicated.margin),
      ]);
    });

    const costs = within(card.getByRole('table', { name: 'Composição do custo' }));
    expect(within(costs.getByRole('row', { name: /Materiais extras/ })).getByText('R$ 2,00')).toBeDefined();
    expect(within(costs.getByRole('row', { name: /Custo total/ })).getByText(formatBRL(result.cost.totalCost))).toBeDefined();
    const extras = within(card.getByRole('table', { name: 'Materiais extras' }));
    expect(within(extras.getByRole('row', { name: /Ímã de neodímio/ })).getAllByRole('cell').map((cell) => cell.textContent))
      .toEqual(['Ímã de neodímio', '2', 'R$ 1,00', 'R$ 2,00']);
  });

  it('lists the parameters and the reference dates', () => {
    renderReport({ params: { ...params, printerId: 'bambu-a1-mini', customPowerW: null, stateUf: 'DF', energyPricePerKwh: 0.8343 }, pieces: [topper] });
    const block = within(screen.getByRole('region', { name: 'Parâmetros' }));
    for (const text of [
      'R$ 0,8343/kWh', 'Distrito Federal (DF)', 'Bambu Lab A1 mini', '80 W em média', 'R$ 4.249,00',
      'Vida útil de 5.000 h', 'R$ 120,00/kg', '5 g', 'R$ 25,00/h', '12%', '0%',
    ]) expect(block.getByText(text)).toBeDefined();

    const footer = within(screen.getByRole('contentinfo'));
    expect(footer.getByText(/Taxas dos canais conferidas em/).textContent).toContain('30/11/2026');
    expect(footer.getByText(/Tarifa de energia: média de Distrito Federal/).textContent).toContain('27/11/2026');
  });

  it('shows the tax notice only while the tax is 0% (RN-14)', () => {
    renderReport({ params, pieces: [topper] });
    expect(screen.getByText(taxNotice)).toBeDefined();
    cleanup();

    // The piece still records 0%, but the calculation follows the parameters.
    renderReport({ params: { ...params, defaultTaxRate: 0.06 }, pieces: [{ ...topper, extras: [] }] });
    expect(screen.queryByText(taxNotice)).toBeNull();
    const card = within(screen.getByRole('region', { name: 'Topper de bolo' }));
    expect(card.getByText('Imposto').parentElement?.textContent).toContain('6%');
    // (15.85 + 6.85) / (1 − 12% − 6% − 30%) = 43.65, rounded up to 43.90 (RN-13).
    expect(card.getByText('Preço indicado').parentElement?.textContent).toContain('R$ 43,90');
  });

  it('explains an empty list of pieces and incomplete parameters', () => {
    renderReport({ params, pieces: [] });
    expect(screen.getByRole('status').textContent).toContain('Nenhuma peça salva.');
    expect(screen.getByRole('link', { name: 'Calcular uma peça' }).getAttribute('href')).toBe('/');
    cleanup();

    renderReport({ params: DEFAULT_PARAMS, pieces: [topper] });
    expect(screen.getByRole('status').textContent).toContain('Parâmetros incompletos');
    expect(screen.getByRole('link', { name: 'Configurar parâmetros' }).getAttribute('href')).toBe('/parametros');
    expect(screen.getAllByText('Não informado').length).toBeGreaterThan(0);
    expect(screen.queryByRole('region', { name: 'Topper de bolo' })).toBeNull();
  });
});

describe('ReportRoute', () => {
  const print = vi.fn();

  beforeEach(() => {
    print.mockClear();
    window.print = print;
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams() as unknown as ReturnType<typeof useSearchParams>);
  });

  async function open(state: { params: Params; pieces: Piece[] }, query = '') {
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams(query) as unknown as ReturnType<typeof useSearchParams>);
    appStore.setState({ ...state, channels: structuredClone(DEFAULT_CHANNELS) });
    render(<ReportRoute />);
    await act(async () => { await appStore.persist.rehydrate(); });
  }

  it('opens the print dialog once the saved state is loaded', async () => {
    await open({ params, pieces: [topper, { ...topper, id: 'copy', name: 'Topper (cópia)' }] });
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    expect(screen.getAllByRole('region', { name: /Topper/ })).toHaveLength(2);

    screen.getByRole('button', { name: 'Imprimir ou salvar em PDF' }).click();
    expect(print).toHaveBeenCalledTimes(2);
  });

  it('prints only the piece named in ?peca=', async () => {
    await open({ params, pieces: [topper, { ...topper, id: 'copy', name: 'Outra peça' }] }, 'peca=copy');
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('region', { name: 'Outra peça' })).toBeDefined();
    expect(screen.queryByRole('region', { name: 'Topper de bolo' })).toBeNull();
  });

  it('does not print when the parameters are incomplete or the piece is unknown', async () => {
    await open({ params: DEFAULT_PARAMS, pieces: [topper] });
    expect(screen.getByRole('status').textContent).toContain('Parâmetros incompletos');
    expect(screen.getByRole('button', { name: 'Imprimir ou salvar em PDF' })).toHaveProperty('disabled', true);
    cleanup();

    await open({ params, pieces: [topper] }, 'peca=missing');
    expect(screen.getByRole('status').textContent).toBe('A peça não foi encontrada neste navegador.');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(print).not.toHaveBeenCalled();
  });
});

describe('PrintLink', () => {
  it('links to the report, optionally for one piece', () => {
    render(<PrintLink />);
    expect(screen.getByRole('link', { name: 'Imprimir ou salvar em PDF' }).getAttribute('href')).toBe('/relatorio');
    cleanup();

    render(<PrintLink label="Imprimir esta peça" pieceId="a b" />);
    expect(screen.getByRole('link', { name: 'Imprimir esta peça' }).getAttribute('href')).toBe('/relatorio?peca=a%20b');
  });

  it('is a disabled button with an explanation while there is nothing saved to print', () => {
    render(<PrintLink label="Imprimir esta peça" disabled hint="Salve a peça para imprimir." />);
    const button = screen.getByRole('button', { name: 'Imprimir esta peça' });
    expect(button).toHaveProperty('disabled', true);
    expect(document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Salve a peça para imprimir.');
    expect(screen.queryByRole('link')).toBeNull();
  });
});
