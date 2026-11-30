import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CSSProperties } from 'react';
import { GlassCard } from '../../components/ui/GlassCard';
import styles from './styleguide.module.css';

const palettes = [
  {
    title: 'Fundo e vidro',
    tokens: [
      '--bg-base', '--bg-blob-1', '--bg-blob-2', '--bg-blob-3', '--glass-fill', '--glass-fill-strong',
      '--glass-tint', '--glass-border', '--glass-highlight', '--glass-fallback', '--glass-reduced-transparency',
    ],
  },
  {
    title: 'Resultado e texto',
    tokens: ['--hero-from', '--hero-to', '--hero-on', '--text-primary', '--text-secondary', '--text-muted'],
  },
  {
    title: 'Acento e estados',
    tokens: ['--accent', '--accent-on', '--positive', '--warning', '--negative'],
  },
];

const metrics = [
  {
    title: 'Vidro, desfoque e sombra',
    tokens: ['--blur-sm', '--blur-md', '--blur-lg', '--bg-blob-blur', '--bg-blob-opacity',
      '--glass-saturate', '--shadow-glass', '--shadow-glass-highlight'],
  },
  { title: 'Raios', tokens: ['--radius-sm', '--radius-md', '--radius-lg', '--radius-full'], sampleClass: styles.radius },
  {
    title: 'Espaçamento',
    tokens: ['--space-1', '--space-2', '--space-3', '--space-4', '--space-5', '--space-6', '--space-7'],
    sampleClass: styles.spacing,
  },
  { title: 'Movimento', tokens: ['--motion-fast', '--motion-base', '--motion-ease'] },
];

const typeSamples = [
  ['display', 'R$ 39,90'],
  ['headline', 'R$ 29,90'],
  ['title', 'Custo da peça'],
  ['body', 'Filamento e energia'],
  ['label', 'Preço indicado'],
  ['caption', 'Tarifa média sem impostos'],
] as const;

function readTokenValues() {
  const source = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');
  const values = new Map<string, string>();

  for (const [, name, value] of source.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)) {
    if (!values.has(name)) values.set(name, value.trim());
  }

  return values;
}

function tokenStyle(name: string): CSSProperties {
  return { '--sample': `var(${name})` } as CSSProperties;
}

export function TokenExamples() {
  const tokenValues = readTokenValues();
  const valueOf = (name: string) => tokenValues.get(name);

  return (
    <section id="tokens" className={styles.section} aria-labelledby="tokens-heading">
      <h2 id="tokens-heading">Tokens</h2>
      <div className={styles.cards}>
        {palettes.map(({ title, tokens }) => (
          <GlassCard title={title} key={title}>
            <dl className={styles.tokenList}>
              {tokens.map((name) => (
                <div key={name} className={styles.tokenRow}>
                  <dt><span className={styles.swatch} style={tokenStyle(name)} aria-hidden="true" /><code>{name}</code></dt>
                  <dd>{valueOf(name)}</dd>
                </div>
              ))}
            </dl>
          </GlassCard>
        ))}
        <GlassCard title="Tipografia">
          <dl className={styles.typeList}>
            {typeSamples.map(([name, sample]) => (
              <div key={name}>
                <dt><code>{name}</code> <span>{valueOf(`--font-size-${name}`)} / {valueOf(`--line-height-${name}`)}</span></dt>
                <dd
                  data-sample={name}
                  style={{ fontSize: `var(--font-size-${name})`, lineHeight: `var(--line-height-${name})` }}
                >
                  {sample}
                </dd>
              </div>
            ))}
            <div><dt><code>--tracking-label</code></dt><dd>{valueOf('--tracking-label')}</dd></div>
            <div><dt><code>--font-geist</code></dt><dd>Geist</dd></div>
            <div><dt><code>--font-geist-mono</code></dt><dd className={styles.mono}>Geist Mono · 0123456789</dd></div>
          </dl>
        </GlassCard>
        {metrics.map(({ title, tokens, sampleClass }) => (
          <GlassCard title={title} key={title}>
            <dl className={styles.tokenList}>
              {tokens.map((name) => (
                <div key={name} className={styles.tokenRow}>
                  <dt>{sampleClass && <span className={sampleClass} style={tokenStyle(name)} aria-hidden="true" />}<code>{name}</code></dt>
                  <dd>{valueOf(name)}</dd>
                </div>
              ))}
            </dl>
          </GlassCard>
        ))}
      </div>
    </section>
  );
}
