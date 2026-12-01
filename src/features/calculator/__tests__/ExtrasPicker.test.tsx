// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ExtrasPicker } from '@/features/calculator/ExtrasPicker';
import type { ExtraDraft } from '@/forms/pieceDraft';

afterEach(cleanup);

describe('ExtrasPicker', () => {
  it('offers the catalog grouped, with the custom material last, and shows how each item is counted', async () => {
    const user = userEvent.setup();
    function Example() {
      const [items, setItems] = useState<ExtraDraft[]>([]);
      return <ExtrasPicker items={items} onItemsChange={setItems} />;
    }
    render(<Example />);
    const select = screen.getByLabelText('Material');
    expect(within(select).getAllByRole('group').map((group) => group.getAttribute('label')))
      .toEqual(['Embalagem', 'Ferragens', 'Adesivos', 'Acabamento']);
    expect(within(select).getAllByRole('option').at(-1)?.textContent).toBe('Outro');

    await user.selectOptions(select, 'Cola quente');
    await user.selectOptions(select, 'Rolamento');
    const unitOf = (label: string) => screen.getByLabelText(label).parentElement?.textContent;
    expect(unitOf('Quantidade de Cola quente')).toBe('aplic.');
    expect(unitOf('Quantidade de Rolamento')).toBe('un.');
  });

  it('adds, edits and removes an extra material without a pointer', async () => {
    const user = userEvent.setup();
    function Example() {
      const [items, setItems] = useState<ExtraDraft[]>([]);
      return <ExtrasPicker items={items} onItemsChange={setItems} />;
    }
    render(<Example />);

    await user.selectOptions(screen.getByLabelText('Material'), 'Ímã de neodímio');
    const quantity = screen.getByLabelText('Quantidade de Ímã de neodímio');
    const unitCost = screen.getByLabelText('Custo unitário de Ímã de neodímio');
    expect(quantity).toHaveProperty('value', '1');

    await user.clear(quantity);
    await user.type(quantity, '2');
    await user.type(unitCost, '1,50');
    expect(quantity).toHaveProperty('value', '2');
    expect(unitCost).toHaveProperty('value', '1,50');
    expect(within(screen.getByLabelText('Material')).queryByRole('option', { name: 'Ímã de neodímio' })).toBeNull();

    screen.getByRole('button', { name: 'Remover Ímã de neodímio' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.queryByLabelText('Quantidade de Ímã de neodímio')).toBeNull();
    // The removed row took its button along; focus stays in the field.
    expect(document.activeElement).toBe(screen.getByLabelText('Material'));
    expect(within(screen.getByLabelText('Material')).getByRole('option', { name: 'Ímã de neodímio' })).toBeTruthy();
  });

  it('adds the custom option more than once and edits or removes each row on its own', async () => {
    const user = userEvent.setup();
    let current: ExtraDraft[] = [];
    function Example() {
      const [items, setItems] = useState<ExtraDraft[]>([]);
      current = items;
      return <ExtrasPicker items={items} onItemsChange={setItems} />;
    }
    render(<Example />);
    const select = screen.getByLabelText('Material');

    await user.selectOptions(select, 'Outro');
    expect(within(select).getByRole('option', { name: 'Outro' })).toBeTruthy();
    await user.type(screen.getByLabelText('Nome do material de Outro'), 'Fita');
    await user.selectOptions(select, 'Ímã de neodímio');
    await user.selectOptions(select, 'Outro');

    await user.type(screen.getByLabelText('Nome do material de Outro 2'), 'Glitter');
    await user.type(screen.getByLabelText('Custo unitário de Outro 2'), '0,75');
    await user.type(screen.getByLabelText('Custo unitário de Outro 1'), '1,50');
    expect(current).toEqual([
      { value: 'outro', quantity: '1', unitCost: '1,50', customName: 'Fita' },
      { value: 'ima-neodimio', quantity: '1', unitCost: '' },
      { value: 'outro', quantity: '1', unitCost: '0,75', customName: 'Glitter' },
    ]);
    expect(within(select).queryByRole('option', { name: 'Ímã de neodímio' })).toBeNull();

    screen.getByRole('button', { name: 'Remover Outro 1' }).focus();
    await user.keyboard('{Enter}');
    expect(current).toEqual([
      { value: 'ima-neodimio', quantity: '1', unitCost: '' },
      { value: 'outro', quantity: '1', unitCost: '0,75', customName: 'Glitter' },
    ]);
    expect(screen.getByLabelText('Nome do material de Outro')).toHaveProperty('value', 'Glitter');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
