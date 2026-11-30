'use client';

import { useState } from 'react';
import { numericFieldError, simulateSale } from '../../domain/calculator';
import { formatFeeTierRange } from '../../domain/feeTiers';
import { formatBRL, formatPercent } from '../../domain/format';
import type { Channel } from '../../domain/types';
import { GlassCard } from '../ui/GlassCard';
import { NumberField } from '../ui/NumberField';
import { Pill } from '../ui/Pill';
import styles from './calculator.module.css';

type PriceSimulationProps = {
  cost: number;
  channels: readonly Channel[];
  taxRate: number;
};

export function PriceSimulation({ cost, channels, taxRate }: PriceSimulationProps) {
  const [input, setInput] = useState('');
  const quotes = simulateSale(input, cost, channels, taxRate);

  return (
    <GlassCard title="Simular preço">
      <NumberField
        label="Preço de venda"
        unit="R$"
        value={input}
        error={numericFieldError(input, 'positive')}
        onChange={(event) => setInput(event.currentTarget.value)}
      />

      {quotes?.length === 0 && <p className={styles.detail}>Nenhum canal de venda ativo.</p>}
      {quotes && quotes.length > 0 && (
        <ul className={styles.simulationChannels} aria-label="Resultado da simulação por canal">
          {quotes.map(({ channel, result }) => (
            <li key={channel.id}>
              <h3>{channel.name}</h3>
              {result.status === 'unavailable' ? <p className={styles.detail}>Preço fora das faixas do canal.</p> : (
                <>
                  <div className={styles.simulationPills}>
                    <Pill>{formatFeeTierRange(result.tier)}</Pill>
                    {result.isLoss
                      ? <Pill tone="negative">Prejuízo</Pill>
                      : result.belowMinimumMargin && <Pill tone="warning">Margem abaixo de 10%</Pill>}
                  </div>
                  <dl className={styles.simulationMetrics}>
                    <div>
                      <dt>{result.isLoss ? 'Prejuízo' : 'Lucro'}</dt>
                      <dd className={result.isLoss ? styles.loss : undefined}>{formatBRL(result.profit).replace(/^-/, '−')}</dd>
                    </div>
                    <div>
                      <dt>Margem real</dt>
                      <dd className={result.isLoss ? styles.loss : undefined}>{formatPercent(result.margin).replace(/^-/, '−')}</dd>
                    </div>
                  </dl>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
