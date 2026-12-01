import { FloppyDisk } from '@phosphor-icons/react';
import Link from 'next/link';
import { costShare, type evaluatePiece } from '../../domain/calculator';
import { formatFeeTierRange } from '../../domain/feeTiers';
import { formatBRL, formatPercent, formatSignedBRL } from '../../domain/format';
import type { FeeTier } from '../../domain/types';
import { Button } from '../ui/Button';
import { GlassCard } from '../ui/GlassCard';
import { Pill } from '../ui/Pill';
import styles from './calculator.module.css';

type Calculation = Extract<ReturnType<typeof evaluatePiece>, { status: 'ready' }>;
type Quote = Calculation['quotes'][number];

/** Shown instead of prices while a required parameter is empty (section 4.1). */
export function MissingParamsNotice() {
  return (
    <div className={styles.warning} role="status">
      Preencha os parâmetros de impressão para ver os preços. <Link href="/parametros">Configurar parâmetros</Link>
    </div>
  );
}

export function PriceHero({ quote, canSave, onSave }: { quote: Quote; canSave: boolean; onSave: () => void }) {
  const { minimum, indicated, channel } = quote;
  const displayedPrice = indicated.status === 'available' ? formatBRL(indicated.price) : null;

  return (
    <section className={styles.hero} aria-labelledby="indicated-price">
      <h2 id="indicated-price" className={styles.heroTag}>Preço indicado</h2>
      <div aria-live="polite">
        {displayedPrice && (
          <p className={styles.heroPrice}>
            <span>{displayedPrice.slice(0, 2)}</span>{' '}{displayedPrice.slice(3)}
          </p>
        )}
        {indicated.status === 'available' && <p className={styles.heroTag}>Preço exato {formatBRL(indicated.exactPrice)}</p>}
        {indicated.status === 'unavailable' && <p className={styles.heroTag}>Margem inviável neste canal</p>}
      </div>
      <div className={styles.heroMeta}>
        <span className={styles.heroTag}>{channel.name}</span>
        {minimum.status === 'available' && (
          <span className={styles.heroTag}>
            Mínimo {formatBRL(minimum.price)} · preço exato {formatBRL(minimum.exactPrice)}
          </span>
        )}
        {indicated.status === 'available' && (
          <span className={styles.heroTag}>Margem real {formatPercent(indicated.margin)}</span>
        )}
      </div>
      <Button className={styles.heroSave} disabled={!canSave} onClick={onSave} aria-label="Salvar peça">
        <FloppyDisk aria-hidden="true" />
      </Button>
    </section>
  );
}

type Price = Quote['minimum'] | Quote['indicated'];

/** One price of a channel row. RN-08 and RN-13 apply to the minimum and the indicated price separately. */
function ChannelPrice({ label, price, rowTier }: { label: string; price: Price; rowTier: FeeTier | null }) {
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
      <strong>{formatBRL(price.price)}</strong>{' '}
      <span>Preço exato {formatBRL(price.exactPrice)}</span>{' '}
      <span>Lucro {formatSignedBRL(price.profit)}</span>{' '}
      <span>Margem real {formatPercent(price.margin)}</span>{' '}
      {price.tier !== rowTier && <><Pill>{formatFeeTierRange(price.tier)}</Pill>{' '}</>}
      {price.adjustedToFloor && <Pill tone="warning">Ajustado para {formatBRL(price.tier.minPrice)}</Pill>}
    </span>
  );
}

export function ChannelCard({ quote, selected, onSelect }: { quote: Quote; selected: boolean; onSelect: () => void }) {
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

export function CostBreakdownBar({ cost }: { cost: Calculation['cost'] }) {
  const entries = [
    ['Filamento', cost.filamentCost, styles.filament],
    ['Energia', cost.energyCost, styles.energy],
    ['Depreciação', cost.depreciationCost, styles.depreciation],
    ['Mão de obra', cost.laborCost, styles.labor],
    ['Falhas', cost.failureCost, styles.failures],
    ['Materiais extras', cost.extrasCost, styles.extras],
  ] as const;

  return (
    <GlassCard title="Custo da peça">
      <p className={styles.total}>{formatBRL(cost.totalCost)}</p>
      <div className={styles.costBar} aria-hidden="true">
        {entries.map(([label, amount, tone]) => (
          <span key={label} className={tone} style={{ width: costShare(amount, cost.totalCost) }} />
        ))}
      </div>
      <dl className={styles.breakdown}>
        {entries.map(([label, amount, tone]) => (
          <div key={label}>
            <dt><span aria-hidden="true" className={tone} />{label}</dt>
            <dd>{formatBRL(amount)}</dd>
          </div>
        ))}
      </dl>
    </GlassCard>
  );
}
