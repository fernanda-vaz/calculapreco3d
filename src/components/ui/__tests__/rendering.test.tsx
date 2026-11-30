import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '../Button';
import { EmptyState } from '../EmptyState';
import { GlassCard } from '../GlassCard';
import { MarginField } from '../MarginField';
import { MultiSelect } from '../MultiSelect';
import { NumberField } from '../NumberField';
import { Pill } from '../Pill';
import { SegmentedControl } from '../SegmentedControl';
import { Select } from '../Select';
import { StatCell } from '../StatCell';
import { Stepper } from '../Stepper';
import { Toast } from '../Toast';

const ignoreAction = () => undefined;
const extras = [{ label: 'Ferragens', options: [{ label: 'Ímã', value: 'magnet' }] }];

describe('base components', () => {
  it('renders Button as a native button and supports disabling it', () => {
    const html = renderToStaticMarkup(<Button disabled>Salvar</Button>);
    expect(html).toContain('<button');
    expect(html).toContain('type="button"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('Salvar');
  });

  it('renders StatCell as a description-list entry', () => {
    const html = renderToStaticMarkup(<dl><StatCell label="Energia" value="R$ 0,42" /></dl>);
    expect(html).toContain('<dt>Energia</dt>');
    expect(html).toContain('R$ 0,42</dd>');
  });

  it('renders Select with a label, grouped options and an accessible error', () => {
    const html = renderToStaticMarkup(<Select id="material" label="Material" options={extras} error="Seleção inválida." />);
    expect(html).toContain('for="material"');
    expect(html).toContain('<optgroup label="Ferragens">');
    expect(html).toContain('aria-describedby="material-error"');
    expect(html).toContain('aria-invalid="true"');
  });

  it('renders a MultiSelect item with quantity, unit cost and removal controls', () => {
    const html = renderToStaticMarkup(
      <MultiSelect label="Materiais extras" options={extras} onItemsChange={ignoreAction}
        items={[{ value: 'magnet', quantity: '2', unitCost: '1,50' }]} />,
    );
    expect(html).toContain('aria-label="Quantidade de Ímã"');
    expect(html).toContain('value="2"');
    expect(html).toContain('aria-label="Custo unitário de Ímã"');
    expect(html).toContain('value="1,50"');
    expect(html).toContain('aria-label="Remover Ímã"');
    expect(html).not.toContain('<option value="magnet"');
  });

  it('renders a glass card with a heading and decorative brackets', () => {
    const html = renderToStaticMarkup(<GlassCard title="Custo da peça" variant="strong"><p>Detalhes</p></GlassCard>);
    expect(html).toContain('class="glass ');
    expect(html).toContain('<h2');
    expect(html).toContain('aria-hidden="true">[ ');
    expect(html).toContain('Custo da peça');
    expect(html).toContain('<p>Detalhes</p>');
  });

  it('preserves comma input and associates the NumberField unit, hint and error', () => {
    const html = renderToStaticMarkup(<NumberField id="weight" label="Peso" unit="g" defaultValue="1,5"
      hint="Peso sem purga." error="Informe um valor maior que zero." />);
    expect(html).toContain('inputMode="decimal"');
    expect(html).toContain('value="1,5"');
    expect(html).toContain('aria-describedby="weight-unit weight-hint weight-error"');
    expect(html).toContain('aria-invalid="true"');
  });

  it('renders the Stepper as a labeled group with native buttons and an output', () => {
    const html = renderToStaticMarkup(<Stepper label="Trocas de cor" value={0} onValueChange={ignoreAction} />);
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Diminuir trocas de cor" disabled=""');
    expect(html).toContain('aria-label="Aumentar trocas de cor"');
    expect(html).toContain('>0</output>');
  });

  it('defaults MarginField to 30% and flags a rate at the minimum', () => {
    expect(renderToStaticMarkup(<MarginField />)).toContain('value="30"');
    const html = renderToStaticMarkup(<MarginField value="10" />);
    expect(html).toContain('required=""');
    expect(html).toContain('Deve ser maior que 10%');
    expect(html).toContain('aria-invalid="true"');
  });

  it('renders SegmentedControl as a fieldset of native radios', () => {
    const html = renderToStaticMarkup(
      <SegmentedControl label="Modo" name="mode" value="a"
        options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} onValueChange={ignoreAction} />,
    );
    expect(html).toContain('<legend>Modo</legend>');
    expect(html.match(/type="radio"/g)).toHaveLength(2);
    expect(html).toContain('checked=""');
    expect(html.match(/name="mode"/g)).toHaveLength(2);
  });

  it('renders a Pill with status text', () => {
    expect(renderToStaticMarkup(<Pill tone="warning">Faixa ajustada</Pill>))
      .toContain('data-tone="warning">Faixa ajustada</span>');
  });

  it('exposes Toast messages to assistive technology', () => {
    expect(renderToStaticMarkup(<Toast message="Peça salva" onDismiss={ignoreAction} />)).toContain('role="status"');
    expect(renderToStaticMarkup(<Toast message="Falha ao salvar" tone="error" onDismiss={ignoreAction} />))
      .toContain('role="alert"');
  });

  it('renders an EmptyState with a decorative icon and native action', () => {
    const html = renderToStaticMarkup(<EmptyState icon="+" message="Nenhuma peça" actionLabel="Criar peça" onAction={ignoreAction} />);
    expect(html).toContain('aria-hidden="true">+</span>');
    expect(html).toContain('Nenhuma peça');
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>Criar peça<\/button>/);
  });
});
