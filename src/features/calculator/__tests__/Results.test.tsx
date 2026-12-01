// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { priceForChannel } from '@/domain/pricing';
import type { Channel } from '@/domain/types';
import { ChannelCard } from '@/features/calculator/ChannelCard';
import { PriceHero } from '@/features/calculator/PriceHero';

afterEach(cleanup);

// Mercado Livre Clássico of the spreadsheet fixture (section 4.6).
const channel: Channel = {
  id: 'ml', name: 'Mercado Livre Clássico', kind: 'marketplace', enabled: true,
  tiers: [
    { id: 'low', minPrice: 0, maxPrice: 78.99, commission: 0.12, fixedFee: 6 },
    { id: 'high', minPrice: 79, maxPrice: null, commission: 0.12, fixedFee: 0 },
  ],
};

function quoteFor(cost: number, margin = 0.3) {
  return { channel, ...priceForChannel(cost, channel, margin, 0) };
}

function columns() {
  const row = screen.getByRole('button', { name: /Mercado Livre Clássico/ });
  const column = (label: string) => within(within(row).getByText(label).parentElement!);
  return { row, minimum: column('Mínimo'), indicated: column('Indicado') };
}

describe('ChannelCard', () => {
  it('shows price, exact price, profit and real margin for the minimum and the indicated price', () => {
    render(<ChannelCard quote={quoteFor(15.85)} selected onSelect={() => undefined} />);
    const { row, minimum, indicated } = columns();
    expect(row.getAttribute('aria-pressed')).toBe('true');
    // (15.85 + 6) / 0.78 = 28.01 and (15.85 + 6) / 0.58 = 37.67, as in section 4.6.
    for (const text of ['R$ 28,90', 'Preço exato R$ 28,01', 'Lucro +R$ 3,58', 'Margem real 12,39%']) {
      expect(minimum.getByText(text)).toBeDefined();
    }
    for (const text of ['R$ 37,90', 'Preço exato R$ 37,67', 'Lucro +R$ 11,50', 'Margem real 30,35%']) {
      expect(indicated.getByText(text)).toBeDefined();
    }
    expect(within(row).getAllByText('Até R$ 78,99')).toHaveLength(1);
    expect(within(row).queryByText(/Ajustado para/)).toBeNull();
  });

  it('flags the indicated price raised to the tier floor and names the other tier of the minimum', () => {
    render(<ChannelCard quote={quoteFor(43.5)} selected={false} onSelect={() => undefined} />);
    const { row, minimum, indicated } = columns();
    expect(within(row.firstElementChild as HTMLElement).getByText('A partir de R$ 79,00')).toBeDefined();
    for (const text of ['R$ 79,90', 'Preço exato R$ 79,00', 'Ajustado para R$ 79,00', 'Margem real 33,56%']) {
      expect(indicated.getByText(text)).toBeDefined();
    }
    for (const text of ['R$ 63,90', 'Preço exato R$ 63,46', 'Até R$ 78,99']) expect(minimum.getByText(text)).toBeDefined();
    expect(minimum.queryByText(/Ajustado para/)).toBeNull();
  });

  it('flags the minimum price raised to the tier floor, apart from the indicated price', () => {
    render(<ChannelCard quote={quoteFor(60)} selected={false} onSelect={() => undefined} />);
    const { minimum, indicated } = columns();
    for (const text of ['R$ 79,90', 'Preço exato R$ 79,00', 'Ajustado para R$ 79,00', 'Lucro +R$ 10,31', 'Margem real 12,91%']) {
      expect(minimum.getByText(text)).toBeDefined();
    }
    for (const text of ['R$ 103,90', 'Preço exato R$ 103,45', 'Lucro +R$ 31,43', 'Margem real 30,25%']) {
      expect(indicated.getByText(text)).toBeDefined();
    }
    expect(indicated.queryByText(/Ajustado para/)).toBeNull();
  });

  it('keeps the minimum when the desired margin is invalid or impossible', () => {
    render(<ChannelCard quote={quoteFor(15.85, 0.1)} selected={false} onSelect={() => undefined} />);
    expect(columns().minimum.getByText('R$ 28,90')).toBeDefined();
    expect(columns().indicated.getByText('—')).toBeDefined();
    expect(columns().indicated.queryByText('Margem inviável neste canal')).toBeNull();
    cleanup();

    render(<ChannelCard quote={quoteFor(15.85, 0.9)} selected={false} onSelect={() => undefined} />);
    expect(columns().minimum.getByText('R$ 28,90')).toBeDefined();
    expect(columns().indicated.getByText('Margem inviável neste canal')).toBeDefined();
  });
});

describe('PriceHero', () => {
  it('shows the exact value of the indicated and of the minimum price', () => {
    render(<PriceHero quote={quoteFor(15.85)} canSave onSave={() => undefined} />);
    const hero = within(screen.getByRole('region', { name: 'Preço indicado' }));
    expect(hero.getByText('Preço exato R$ 37,67')).toBeDefined();
    expect(hero.getByText('Mínimo R$ 28,90 · preço exato R$ 28,01')).toBeDefined();
    expect(hero.getByText('Margem real 30,35%')).toBeDefined();
  });
});
