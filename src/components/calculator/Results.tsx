import { costShare, type evaluatePiece } from '../../domain/calculator';
import { formatBRL, formatPercent } from '../../domain/format';
import type { FeeTier } from '../../domain/types';
import { Button } from '../ui/Button';
import { GlassCard } from '../ui/GlassCard';
import { Pill } from '../ui/Pill';
import styles from './calculator.module.css';

type Calculation = Extract<ReturnType<typeof evaluatePiece>, { status: 'ready' }>;
type Quote = Calculation['quotes'][number];

function tierLabel(tier: FeeTier) {
  if (tier.minPrice === 0 && tier.maxPrice === null) return 'Sem faixa de preço';
  if (tier.maxPrice === null) return `A partir de ${formatBRL(tier.minPrice)}`;
  if (tier.minPrice === 0) return `Até ${formatBRL(tier.maxPrice)}`;
  return `${formatBRL(tier.minPrice)} a ${formatBRL(tier.maxPrice)}`;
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
        {minimum.status === 'available' && <span className={styles.heroTag}>Mínimo {formatBRL(minimum.price)}</span>}
        {indicated.status === 'available' && (
          <span className={styles.heroTag}>Margem real {formatPercent(indicated.margin)}</span>
        )}
      </div>
      <Button className={styles.heroSave} disabled={!canSave} onClick={onSave} aria-label="Salvar peça">
        <span aria-hidden="true">✓</span>
      </Button>
    </section>
  );
}

export function ChannelCard({ quote, selected, onSelect }: { quote: Quote; selected: boolean; onSelect: () => void }) {
  const { minimum, indicated, channel } = quote;
  const tier = indicated.status === 'available' ? indicated.tier : minimum.status === 'available' ? minimum.tier : null;

  return (
    <button type="button" className={styles.channel} aria-pressed={selected} onClick={onSelect}>
      <span className={styles.channelHeading}>
        <strong>{channel.name}</strong>
        {tier && <Pill>{tierLabel(tier)}</Pill>}
        {indicated.status === 'available' && indicated.adjustedToFloor && (
          <Pill tone="warning">Ajustado para {formatBRL(indicated.tier.minPrice)}</Pill>
        )}
      </span>
      <span className={styles.channelMetrics}>
        <span>Mínimo <strong>{minimum.status === 'available' ? formatBRL(minimum.price) : '—'}</strong></span>
        <span>Indicado <strong>{indicated.status === 'available' ? formatBRL(indicated.price) : '—'}</strong></span>
        <span>Lucro <strong>{indicated.status === 'available' ? formatBRL(indicated.profit) : '—'}</strong></span>
      </span>
      {indicated.status === 'unavailable' && <span className={styles.detail}>Margem inviável neste canal</span>}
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
