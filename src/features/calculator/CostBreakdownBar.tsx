import { GlassCard } from '@/components/ui/GlassCard';
import { costBreakdown, type PieceCost } from '@/domain/cost';
import { formatBRL } from '@/domain/format';
import styles from './calculator.module.css';

/** Total cost of the piece and how it splits into its parts. */
export function CostBreakdownBar({ cost }: { cost: PieceCost }) {
  const parts = costBreakdown(cost);

  return (
    <GlassCard title="Custo da peça">
      <p className={styles.total}>{formatBRL(cost.totalCost)}</p>
      <div className={styles.costBar} aria-hidden="true">
        {parts.map(({ id, share }) => <span key={id} className={styles[id]} style={{ flexGrow: share }} />)}
      </div>
      <dl className={styles.breakdown}>
        {parts.map(({ id, label, amount }) => (
          <div key={id}>
            <dt><span aria-hidden="true" className={styles[id]} />{label}</dt>
            <dd>{formatBRL(amount)}</dd>
          </div>
        ))}
      </dl>
    </GlassCard>
  );
}
