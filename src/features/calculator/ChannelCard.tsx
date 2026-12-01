import { Pill } from '@/components/ui/Pill';
import type { ChannelQuote } from '@/domain/calculator';
import { formatFeeTierRange } from '@/domain/feeTiers';
import { formatBRL, formatPercent, formatSignedBRL } from '@/domain/format';
import type { IndicatedPrice } from '@/domain/pricing';
import type { FeeTier } from '@/domain/types';
import styles from './calculator.module.css';

type ChannelPriceProps = { label: string; price: IndicatedPrice; rowTier: FeeTier | null };

/** One price of a channel row. RN-08 and RN-13 apply to the minimum and the indicated price separately. */
function ChannelPrice({ label, price, rowTier }: ChannelPriceProps) {
  if (price.status !== 'available') {
    return (
      <span className={styles.channelPrice}>
        <span>{label}</span>{' '}
        <strong>—</strong>{' '}
        {price.status === 'unavailable' && <span>Margem inviável neste canal</span>}
      </span>
    );
  }

  return (
    <span className={styles.channelPrice}>
      <span>{label}</span>{' '}
      <strong key={price.price}>{formatBRL(price.price)}</strong>{' '}
      <span>Preço exato {formatBRL(price.exactPrice)}</span>{' '}
      <span>Lucro {formatSignedBRL(price.profit)}</span>{' '}
      <span>Margem real {formatPercent(price.margin)}</span>{' '}
      {price.tier !== rowTier && <><Pill>{formatFeeTierRange(price.tier)}</Pill>{' '}</>}
      {price.adjustedToFloor && <Pill tone="warning">Ajustado para {formatBRL(price.tier.minPrice)}</Pill>}
    </span>
  );
}

type ChannelCardProps = { quote: ChannelQuote; selected: boolean; onSelect: () => void };

/** One channel of the list; selecting it puts the channel in the PriceHero. */
export function ChannelCard({ quote, selected, onSelect }: ChannelCardProps) {
  const { minimum, indicated, channel } = quote;
  const tier = indicated.status === 'available' ? indicated.tier : minimum.status === 'available' ? minimum.tier : null;

  return (
    <button type="button" className={styles.channel} aria-pressed={selected} onClick={onSelect}>
      <span className={styles.channelHeading}>
        <strong>{channel.name}</strong>{' '}
        {tier && <Pill>{formatFeeTierRange(tier)}</Pill>}
      </span>{' '}
      <span className={styles.channelMetrics}>
        <ChannelPrice label="Mínimo" price={minimum} rowTier={tier} />{' '}
        <ChannelPrice label="Indicado" price={indicated} rowTier={tier} />
      </span>
    </button>
  );
}
