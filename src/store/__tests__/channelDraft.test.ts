import { describe, expect, it } from 'vitest';
import { draftFromChannel, parseChannelDraft, type ChannelDraft } from '../../domain/channelDraft';
import { DEFAULT_CHANNELS } from '../../domain/defaults';
import { channelSchema } from '../schema';

const draft: ChannelDraft = {
  id: 'custom',
  name: 'Encomendas',
  enabled: true,
  kind: 'presencial',
  tiers: [
    { id: 'first', minPrice: '0', maxPrice: '49,99', commission: '12,5', fixedFee: '3,50' },
    { id: 'last', minPrice: '50', maxPrice: '', commission: '8', fixedFee: '0' },
  ],
};

describe('channel editor validation', () => {
  it.each(DEFAULT_CHANNELS)('round-trips $name without changing its rates', (channel) => {
    expect(channelSchema.parse(parseChannelDraft(draftFromChannel(channel)))).toEqual(channel);
  });

  it('accepts comma decimals and an open-ended final range', () => {
    expect(channelSchema.parse(parseChannelDraft(draft)).tiers).toEqual([
      { id: 'first', minPrice: 0, maxPrice: 49.99, commission: 0.125, fixedFee: 3.5 },
      { id: 'last', minPrice: 50, maxPrice: null, commission: 0.08, fixedFee: 0 },
    ]);
  });

  it.each([
    { minPrice: '51' },
    { minPrice: '49,99' },
    { maxPrice: '99,99' },
    { maxPrice: 'inválido' },
    { commission: '100' },
    { fixedFee: '-1' },
  ])('rejects invalid changes to the final range: %o', (change) => {
    const invalid = { ...draft, tiers: [draft.tiers[0], { ...draft.tiers[1], ...change }] };
    expect(channelSchema.safeParse(parseChannelDraft(invalid)).success).toBe(false);
  });
});
