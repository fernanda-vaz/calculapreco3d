import { formatNumericInput, parseParameterNumber } from './numberInput';
import type { Channel, FeeTier } from '@/domain/types';

export type TierDraft = {
  id: string;
  minPrice: string;
  maxPrice: string;
  commission: string;
  fixedFee: string;
};

export type ChannelDraft = Omit<Channel, 'tiers'> & { tiers: TierDraft[] };

function draftTier(tier: FeeTier): TierDraft {
  return {
    id: tier.id,
    minPrice: formatNumericInput(tier.minPrice),
    maxPrice: formatNumericInput(tier.maxPrice),
    commission: formatNumericInput(tier.commission, true),
    fixedFee: formatNumericInput(tier.fixedFee),
  };
}

export function draftFromChannel(channel: Channel): ChannelDraft {
  return { ...channel, tiers: channel.tiers.map(draftTier) };
}

export function parseChannelDraft(draft: ChannelDraft) {
  return {
    ...draft,
    tiers: draft.tiers.map((tier) => ({
      id: tier.id,
      minPrice: parseParameterNumber(tier.minPrice),
      maxPrice: tier.maxPrice.trim() ? parseParameterNumber(tier.maxPrice) ?? NaN : null,
      commission: parseParameterNumber(tier.commission, true),
      fixedFee: parseParameterNumber(tier.fixedFee),
    })),
  };
}

/** A tier with nothing typed yet, to be appended to a channel being edited. */
export function emptyTierDraft(id: string): TierDraft {
  return { id, minPrice: '', maxPrice: '', commission: '0', fixedFee: '0' };
}

/** A new channel: one open-ended tier starting at zero, with no fees. */
export function emptyChannelDraft(id: string, tierId: string): ChannelDraft {
  return { id, name: '', enabled: true, kind: 'marketplace', tiers: [{ ...emptyTierDraft(tierId), minPrice: '0' }] };
}
