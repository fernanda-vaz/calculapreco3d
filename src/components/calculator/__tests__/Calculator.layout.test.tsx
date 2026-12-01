// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PRINTERS } from '../../../domain/printers';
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
