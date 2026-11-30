import Link from 'next/link';
import { formatFeeTierRange } from '../../domain/feeTiers';
import { formatBRL, formatDecimal, formatIsoDate, formatLongDate, formatPercent } from '../../domain/format';
import type { PriceReport } from '../../domain/report';
import styles from './report.module.css';

type ReportPiece = PriceReport['pieces'][number];
type ReadyResult = Extract<ReportPiece['result'], { status: 'ready' }>;

const MISSING = 'Não informado';

function valueOr<T>(value: T | null, format: (value: T) => string): string {
  return value === null ? MISSING : format(value);
}

function ParameterBlock({ report }: { report: PriceReport }) {
  const { params, tariff, printerName, printerPowerW } = report;
  const cells: [label: string, value: string, detail?: string][] = [
    [
      'Estado e energia',
      valueOr(params.energyPricePerKwh, (price) => `R$ ${formatDecimal(price, 4, 2)}/kWh`),
      tariff ? `${tariff.name} (${tariff.uf})` : 'Tarifa informada manualmente',
    ],
    [
      'Impressora e potência',
      printerName ?? MISSING,
      valueOr(printerPowerW, (power) => `${formatDecimal(power)} W em média`),
    ],
    [
      'Custo e vida útil',
      valueOr(params.printerCost, formatBRL),
      valueOr(params.printerLifeHours, (hours) => `Vida útil de ${formatDecimal(hours)} h`),
    ],
    ['Filamento', valueOr(params.filamentPricePerKg, (price) => `${formatBRL(price)}/kg`)],
    ['Purga', valueOr(params.purgePerColorSwapG, (grams) => `${formatDecimal(grams)} g`), 'Por troca de cor'],
    ['Mão de obra', valueOr(params.laborRatePerHour, (rate) => `${formatBRL(rate)}/h`)],
    ['Falha', formatPercent(params.failureRate), 'Taxa média de falha de impressão'],
    ['Imposto', formatPercent(params.defaultTaxRate), 'Sobre o preço de venda'],
  ];

  return (
    <section className={styles.block} aria-labelledby="report-params">
      <h2 id="report-params">Parâmetros</h2>
      <dl className={styles.params}>
        {cells.map(([label, value, detail]) => (
          <div key={label}>
            <dt className={styles.label}>{label}</dt>
            <dd>{value}</dd>
            {detail && <dd className={styles.muted}>{detail}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}

function CostTable({ cost }: { cost: ReadyResult['cost'] }) {
  const rows = [
    ['Filamento', cost.filamentCost],
    ['Energia', cost.energyCost],
    ['Depreciação', cost.depreciationCost],
    ['Mão de obra', cost.laborCost],
    ['Falhas', cost.failureCost],
    ['Materiais extras', cost.extrasCost],
  ] as const;

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption>Composição do custo</caption>
        <thead>
          <tr><th scope="col">Parcela</th><th scope="col" className={styles.number}>Valor</th></tr>
        </thead>
        <tbody>
          {rows.map(([label, amount]) => (
            <tr key={label}><td>{label}</td><td className={styles.number}>{formatBRL(amount)}</td></tr>
          ))}
        </tbody>
        <tfoot>
          <tr><th scope="row">Custo total</th><td className={styles.number}>{formatBRL(cost.totalCost)}</td></tr>
        </tfoot>
      </table>
    </div>
  );
}

function ExtrasTable({ extras }: { extras: ReportPiece['extras'] }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption>Materiais extras</caption>
        <thead>
          <tr>
            <th scope="col">Material</th>
            <th scope="col" className={styles.number}>Quantidade</th>
            <th scope="col" className={styles.number}>Custo unitário</th>
            <th scope="col" className={styles.number}>Total</th>
          </tr>
        </thead>
        <tbody>
          {extras.length === 0 && <tr><td colSpan={4}>Sem materiais extras.</td></tr>}
          {extras.map(({ name, quantity, unitCost, total }, index) => (
            <tr key={index}>
              <td>{name}</td>
              <td className={styles.number}>{formatDecimal(quantity, 3)}</td>
              <td className={styles.number}>{formatBRL(unitCost)}</td>
              <td className={styles.number}>{formatBRL(total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ChannelTable({ quotes }: { quotes: ReadyResult['quotes'] }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption>Preços por canal</caption>
        <thead>
          <tr>
            <th scope="col">Canal</th>
            <th scope="col" className={styles.number}>Mínimo</th>
            <th scope="col" className={styles.number}>Indicado</th>
            <th scope="col" className={styles.number}>Lucro</th>
            <th scope="col" className={styles.number}>Margem real</th>
          </tr>
        </thead>
        <tbody>
          {quotes.length === 0 && <tr><td colSpan={5}>Nenhum canal de venda ativo.</td></tr>}
          {quotes.map(({ channel, minimum, indicated }) => {
            const available = indicated.status === 'available' ? indicated : null;
            const tier = available?.tier ?? (minimum.status === 'available' ? minimum.tier : null);
            return (
              <tr key={channel.id}>
                <th scope="row">
                  {channel.name}
                  {tier && <span className={styles.muted}> · {formatFeeTierRange(tier)}</span>}
                  {available?.adjustedToFloor && (
                    <span className={styles.muted}> · Ajustado para {formatBRL(available.tier.minPrice)}</span>
                  )}
                  {indicated.status === 'unavailable' && <span className={styles.muted}> · Margem inviável neste canal</span>}
                </th>
                <td className={styles.number}>{minimum.status === 'available' ? formatBRL(minimum.price) : '—'}</td>
                <td className={styles.number}>{available ? formatBRL(available.price) : '—'}</td>
                <td className={styles.number}>{available ? formatBRL(available.profit) : '—'}</td>
                <td className={styles.number}>{available ? formatPercent(available.margin) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PieceCard({ entry }: { entry: ReportPiece }) {
  const { piece, result, featured, filamentPricePerKg, extras } = entry;
  const headingId = `report-piece-${piece.id}`;

  if (result.status !== 'ready') {
    return (
      <section className={styles.card} aria-labelledby={headingId}>
        <h2 id={headingId}>{piece.name}</h2>
        <p className={styles.notice}>Não foi possível calcular esta peça. Abra a peça na tela Calcular e revise os dados.</p>
      </section>
    );
  }

  const indicated = featured?.indicated.status === 'available' ? featured.indicated : null;
  const minimum = featured?.minimum.status === 'available' ? featured.minimum : null;
  const facts: [label: string, value: string][] = [
    ['Tempo de impressão', `${formatDecimal(piece.printHours)} h`],
    ['Peso líquido', `${formatDecimal(piece.netWeightG)} g`],
    ['Trocas de cor', formatDecimal(piece.colorSwaps)],
    ['Pós-processamento', `${formatDecimal(piece.postProcessMin)} min`],
    ['Filamento', valueOr(filamentPricePerKg, (price) => `${formatBRL(price)}/kg`)],
    ['Filamento total', `${formatDecimal(result.cost.totalFilamentG)} g`],
    ['Lucro desejado', formatPercent(piece.margin)],
    ['Imposto', formatPercent(result.piece.taxRate)],
  ];

  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <div className={styles.cardHead}>
        <div>
          <h2 id={headingId}>{piece.name}</h2>
          <p className={styles.muted}>{featured ? featured.channel.name : 'Nenhum canal de venda ativo'}</p>
        </div>
        {featured && (
          <dl className={styles.prices}>
            <div>
              <dt className={styles.label}>Preço indicado</dt>
              <dd className={styles.indicated}>{indicated ? formatBRL(indicated.price) : '—'}</dd>
              <dd className={styles.muted}>
                {indicated ? `Preço exato ${formatBRL(indicated.exactPrice)}` : 'Margem inviável neste canal'}
              </dd>
            </div>
            <div>
              <dt className={styles.label}>Preço mínimo</dt>
              <dd className={styles.minimum}>{minimum ? formatBRL(minimum.price) : '—'}</dd>
              {minimum && <dd className={styles.muted}>Preço exato {formatBRL(minimum.exactPrice)}</dd>}
            </div>
          </dl>
        )}
      </div>
      <dl className={styles.facts}>
        {facts.map(([label, value]) => (
          <div key={label}><dt className={styles.muted}>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <CostTable cost={result.cost} />
      <ExtrasTable extras={extras} />
      <ChannelTable quotes={result.quotes} />
    </section>
  );
}

export function PrintReport({ report, issuedAt }: { report: PriceReport; issuedAt: Date }) {
  const { params, tariff } = report;

  return (
    <article className={styles.sheet} aria-labelledby="report-title">
      <div className={styles.strip} aria-hidden="true" />
      <div className={styles.content}>
        <header className={styles.header}>
          <p className={styles.app}>Calcula preço 3D</p>
          <h1 id="report-title">Relatório de preços</h1>
          <p className={styles.muted}>
            Emitido em <time dateTime={issuedAt.toISOString()}>{formatLongDate(issuedAt)}</time>
          </p>
        </header>

        <ParameterBlock report={report} />

        {report.missingParams ? (
          <p className={styles.notice} role="status">
            Parâmetros incompletos: preencha os parâmetros de impressão para calcular os preços.{' '}
            <Link href="/parametros">Configurar parâmetros</Link>
          </p>
        ) : report.pieces.length === 0 ? (
          <p className={styles.notice} role="status">
            Nenhuma peça salva. Calcule uma peça e salve-a para que ela apareça no relatório.{' '}
            <Link href="/">Calcular uma peça</Link>
          </p>
        ) : (
          <section className={styles.pieces} aria-label="Peças">
            {report.pieces.map((entry) => <PieceCard key={entry.piece.id} entry={entry} />)}
          </section>
        )}

        <footer className={`${styles.footer} ${styles.muted}`}>
          <p>
            Taxas dos canais conferidas em{' '}
            <time dateTime={report.feesReferenceDate}>{formatIsoDate(report.feesReferenceDate)}</time>.
          </p>
          {tariff ? (
            <p>
              Tarifa de energia: média de {tariff.name} em{' '}
              <time dateTime={tariff.referenceDate}>{formatIsoDate(tariff.referenceDate)}</time>
              {params.energyPriceEdited ? ', com valor alterado manualmente.' : ', sem impostos.'}
            </p>
          ) : (
            <p>Tarifa de energia informada manualmente, sem data de referência.</p>
          )}
          {report.taxNotConsidered && (
            <p className={styles.taxNotice}>Imposto sobre a venda não considerado neste cálculo</p>
          )}
        </footer>
      </div>
    </article>
  );
}
