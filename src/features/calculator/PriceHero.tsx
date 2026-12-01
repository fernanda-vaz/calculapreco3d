import { FloppyDisk } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import type { ChannelQuote } from '@/domain/calculator';
import { formatBRL, formatPercent } from '@/domain/format';
import styles from './calculator.module.css';

type PriceHeroProps = { quote: ChannelQuote; canSave: boolean; onSave: () => void };

/** The indicated price of the selected channel, the largest element of the screen. */
export function PriceHero({ quote, canSave, onSave }: PriceHeroProps) {
  const { minimum, indicated, channel } = quote;
  const displayedPrice = indicated.status === 'available' ? formatBRL(indicated.price) : null;

  return (
    <section className={styles.hero} aria-labelledby="indicated-price">
      <h2 id="indicated-price" className={styles.heroTag}>Preço indicado</h2>
      <div aria-live="polite">
        {displayedPrice && (
          <p key={displayedPrice} className={styles.heroPrice}>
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
