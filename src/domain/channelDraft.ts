import { formatNumericInput, parseParameterNumber } from './fieldValues';
import type { Channel, FeeTier } from './types';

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
