// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import type { Channel } from '@/domain/types';
import { PriceSimulation } from '@/features/calculator/PriceSimulation';
import styles from '@/features/calculator/calculator.module.css';

afterEach(cleanup);

const direct: Channel = {
  id: 'direct', name: 'Venda direta', kind: 'presencial', enabled: true,
  tiers: [{ id: 'all', minPrice: 0, maxPrice: null, commission: 0, fixedFee: 0 }],
};

const marketplace: Channel = {
  id: 'market', name: 'Marketplace', kind: 'marketplace', enabled: true,
  tiers: [
    { id: 'low', minPrice: 0, maxPrice: 19.99, commission: 0.1, fixedFee: 5 },
    { id: 'high', minPrice: 20, maxPrice: null, commission: 0.1, fixedFee: 2 },
  ],
};

describe('PriceSimulation', () => {
  it('uses the entered price and the matching tier, marks low margins and shows profit and loss with an explicit sign', async () => {
    const user = userEvent.setup();
    render(<PriceSimulation cost={19} channels={[direct, marketplace, { ...direct, id: 'disabled', name: 'Canal desativado', enabled: false }]} taxRate={0} />);
    const input = screen.getByRole('textbox', { name: 'Preço de venda' });
    await user.type(input, '20,03');

    const list = screen.getByRole('list', { name: 'Resultado da simulação por canal' });
    const [directResult, marketResult] = within(list).getAllByRole('listitem');
    expect(within(directResult).getByText('+R$ 1,03')).toBeDefined();
    expect(within(directResult).getByText('5,14%')).toBeDefined();
    expect(within(directResult).getByText('Margem abaixo de 10%')).toBeDefined();
    expect(within(marketResult).getByText('A partir de R$ 20,00')).toBeDefined();
    expect(within(marketResult).getByText('−R$ 2,97').className).toBe(styles.loss);
    expect(within(marketResult).getByText('−14,84%').className).toBe(styles.loss);
  });

  it('clears the results when the price becomes invalid', async () => {
    const user = userEvent.setup();
    render(<PriceSimulation cost={10} channels={[direct]} taxRate={0} />);
    const input = screen.getByRole('textbox', { name: 'Preço de venda' });
    await user.type(input, '20');
    expect(screen.getByRole('list')).toBeDefined();

    await user.clear(input);
    await user.type(input, '0');
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByText('Informe um valor maior que zero.')).toBeDefined();
  });
});
