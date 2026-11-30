// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { EmptyState } from '../EmptyState';
import { MarginField } from '../MarginField';
import { MultiSelect, type MultiSelectItem } from '../MultiSelect';
import { NumberField } from '../NumberField';
import { SegmentedControl } from '../SegmentedControl';
import { Select } from '../Select';
import { Stepper } from '../Stepper';
import { Toast } from '../Toast';

const extras = [{ label: 'Ferragens', options: [{ value: 'magnet', label: 'Ímã' }, { value: 'screw', label: 'Parafuso' }] }];

beforeAll(() => {
  // jsdom may not implement the modal dialog API; this mirrors the parts BottomSheet relies on.
  const dialog = HTMLDialogElement.prototype;
  dialog.showModal ??= function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  dialog.close ??= function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('keyboard interaction', () => {
  it('activates Button with Enter and Space, and skips it when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<><Button onClick={onClick}>Salvar</Button><Button disabled onClick={onClick}>Excluir</Button></>);

    await user.tab();
    expect(screen.getByRole('button', { name: 'Salvar' })).toHaveProperty('tabIndex', 0);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Salvar' }));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);

    await user.tab();
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: 'Excluir' }));
  });

  it('reaches Select by keyboard and reports the chosen option', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select label="Material" options={extras} placeholder="Escolher"
      onChange={(event) => onChange(event.currentTarget.value)} />);

    await user.tab();
    const select = screen.getByLabelText('Material');
    expect(document.activeElement).toBe(select);
    await user.selectOptions(select, 'Parafuso');
    expect(onChange).toHaveBeenCalledWith('screw');
  });

  it('adds, edits and removes a MultiSelect item without a pointer', async () => {
    const user = userEvent.setup();
    function Example() {
      const [items, setItems] = useState<MultiSelectItem[]>([]);
      return <MultiSelect label="Materiais extras" options={extras} items={items} onItemsChange={setItems} />;
    }
    render(<Example />);

    await user.selectOptions(screen.getByLabelText('Materiais extras'), 'Ímã');
    const quantity = screen.getByLabelText('Quantidade de Ímã');
    const unitCost = screen.getByLabelText('Custo unitário de Ímã');
    expect(quantity).toHaveProperty('value', '1');

    await user.clear(quantity);
    await user.type(quantity, '2');
    await user.type(unitCost, '1,50');
    expect(quantity).toHaveProperty('value', '2');
    expect(unitCost).toHaveProperty('value', '1,50');
    expect(within(screen.getByLabelText('Materiais extras')).queryByRole('option', { name: 'Ímã' })).toBeNull();

    screen.getByRole('button', { name: 'Remover Ímã' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.queryByLabelText('Quantidade de Ímã')).toBeNull();
    // The removed row took its button along; focus stays in the field.
    expect(document.activeElement).toBe(screen.getByLabelText('Materiais extras'));
    expect(within(screen.getByLabelText('Materiais extras')).getByRole('option', { name: 'Ímã' })).toBeTruthy();
  });

  it('adds the custom option more than once and edits or removes each row on its own', async () => {
    const user = userEvent.setup();
    const options = [...extras, { value: 'outro', label: 'Outro' }];
    let current: MultiSelectItem[] = [];
    function Example() {
      const [items, setItems] = useState<MultiSelectItem[]>([]);
      current = items;
      return <MultiSelect label="Materiais extras" options={options} items={items} onItemsChange={setItems} customOption="outro" />;
    }
    render(<Example />);
    const select = screen.getByLabelText('Materiais extras');

    await user.selectOptions(select, 'Outro');
    expect(within(select).getByRole('option', { name: 'Outro' })).toBeTruthy();
    await user.type(screen.getByLabelText('Nome do material de Outro'), 'Fita');
    await user.selectOptions(select, 'Ímã');
    await user.selectOptions(select, 'Outro');

    await user.type(screen.getByLabelText('Nome do material de Outro 2'), 'Glitter');
    await user.type(screen.getByLabelText('Custo unitário de Outro 2'), '0,75');
    await user.type(screen.getByLabelText('Custo unitário de Outro 1'), '1,50');
    expect(current).toEqual([
      { value: 'outro', quantity: '1', unitCost: '1,50', customName: 'Fita' },
      { value: 'magnet', quantity: '1', unitCost: '' },
      { value: 'outro', quantity: '1', unitCost: '0,75', customName: 'Glitter' },
    ]);
    expect(within(select).queryByRole('option', { name: 'Ímã' })).toBeNull();

    screen.getByRole('button', { name: 'Remover Outro 1' }).focus();
    await user.keyboard('{Enter}');
    expect(current).toEqual([
      { value: 'magnet', quantity: '1', unitCost: '' },
      { value: 'outro', quantity: '1', unitCost: '0,75', customName: 'Glitter' },
    ]);
    expect(screen.getByLabelText('Nome do material de Outro')).toHaveProperty('value', 'Glitter');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('keeps the comma typed into NumberField', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<NumberField label="Peso" unit="g" onChange={(event) => onChange(event.currentTarget.value)} />);

    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText('Peso'));
    await user.keyboard('1,5');
    expect(onChange).toHaveBeenLastCalledWith('1,5');
  });

  it('steps the Stepper up and down from the keyboard and stops at the minimum', async () => {
    const user = userEvent.setup();
    function Example() {
      const [value, setValue] = useState(0);
      return <Stepper label="Trocas de cor" value={value} onValueChange={setValue} />;
    }
    render(<Example />);
    const decrease = screen.getByRole('button', { name: 'Diminuir trocas de cor' });
    const increase = screen.getByRole('button', { name: 'Aumentar trocas de cor' });
    expect(decrease).toHaveProperty('disabled', true);

    await user.tab();
    expect(document.activeElement).toBe(increase);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(screen.getByRole('status').textContent).toBe('2');

    decrease.focus();
    await user.keyboard('{Enter}{Enter}');
    expect(screen.getByRole('status').textContent).toBe('0');
    expect(decrease).toHaveProperty('disabled', true);
  });

  it('flags MarginField while the typed margin is 10% or less', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<MarginField onValueChange={onValueChange} />);
    const field = screen.getByLabelText('Lucro desejado (%)');
    expect(field.getAttribute('aria-invalid')).toBeNull();

    await user.tab();
    await user.clear(field);
    await user.keyboard('10');
    expect(onValueChange).toHaveBeenLastCalledWith('10');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Informe um lucro maior que 10% e menor que 100%.')).toBeTruthy();

    await user.keyboard(',5');
    expect(field.getAttribute('aria-invalid')).toBeNull();
    expect(screen.getByText('Deve ser maior que 10%')).toBeTruthy();
  });

  it('moves the SegmentedControl selection with the arrow keys', async () => {
    const user = userEvent.setup();
    function Example() {
      const [value, setValue] = useState('duvida');
      return <SegmentedControl label="Tipo" value={value} onValueChange={setValue} options={[
        { value: 'duvida', label: 'Dúvida' }, { value: 'sugestao', label: 'Sugestão' }, { value: 'comentario', label: 'Comentário' },
      ]} />;
    }
    render(<Example />);

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Dúvida' }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Sugestão' })).toHaveProperty('checked', true);
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Dúvida' })).toHaveProperty('checked', true);
  });

  it('runs the EmptyState action with Enter', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<EmptyState icon="+" message="Nenhuma peça salva." actionLabel="Calcular uma peça" onAction={onAction} />);

    await user.tab();
    await user.keyboard('{Enter}');
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('dismisses Toast after three seconds', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<Toast message="Peça salva." onDismiss={onDismiss} />);

    vi.advanceTimersByTime(2999);
    expect(onDismiss).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});

describe('BottomSheet', () => {
  function Example() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Editar canal</Button>
        <BottomSheet open={open} title="Editar canal" onClose={() => setOpen(false)}>
          <label>Nome<input /></label>
          <Button>Salvar canal</Button>
        </BottomSheet>
      </>
    );
  }

  async function openSheet() {
    const user = userEvent.setup();
    render(<Example />);
    const opener = screen.getByRole('button', { name: 'Editar canal' });
    opener.focus();
    await user.keyboard('{Enter}');
    const dialog = screen.getByRole('dialog', { name: 'Editar canal' });
    return { user, opener, dialog };
  }

  it('opens as a modal dialog and moves focus inside it', async () => {
    const { dialog } = await openSheet();
    expect(dialog).toHaveProperty('open', true);
    expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Fechar' }));
  });

  it('keeps Tab and Shift+Tab inside the sheet', async () => {
    const { user, dialog } = await openSheet();
    const close = within(dialog).getByRole('button', { name: 'Fechar' });
    const save = within(dialog).getByRole('button', { name: 'Salvar canal' });

    await user.tab({ shift: true });
    expect(document.activeElement).toBe(save);
    await user.tab();
    expect(document.activeElement).toBe(close);
    await user.tab();
    expect(document.activeElement).toBe(within(dialog).getByLabelText('Nome'));
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(close);
  });

  it('closes on Esc and returns focus to the control that opened it', async () => {
    const { opener, dialog } = await openSheet();

    // Browsers turn Esc on a modal dialog into a cancelable "cancel" event.
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(dialog).toHaveProperty('open', false);
    expect(document.activeElement).toBe(opener);
  });

  it('closes from the keyboard through the Fechar button', async () => {
    const { user, opener, dialog } = await openSheet();
    await user.keyboard('{Enter}');
    expect(dialog).toHaveProperty('open', false);
    expect(document.activeElement).toBe(opener);
  });
});
