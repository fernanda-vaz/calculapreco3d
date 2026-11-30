'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { formatNumericInput, parseParameterNumber } from '../../domain/fieldValues';
import { PRINTERS } from '../../domain/printers';
import { paramsSchema } from '../../store/schema';
import { useAppStore } from '../../store/useAppStore';
import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { NumberField } from '../../components/ui/NumberField';
import { Select, type SelectOption } from '../../components/ui/Select';
import styles from '../../components/calculator/calculator.module.css';

const fields = [
  { key: 'energyPricePerKwh', label: 'Preço da energia', unit: 'R$/kWh', example: '0,80' },
  { key: 'customPowerW', label: 'Potência média', unit: 'W', example: '350' },
  { key: 'printerCost', label: 'Custo da impressora', unit: 'R$', example: '4249,00' },
  { key: 'printerLifeHours', label: 'Vida útil', unit: 'h', example: '5000' },
  { key: 'filamentPricePerKg', label: 'Preço do filamento', unit: 'R$/kg', example: '120,00' },
  { key: 'purgePerColorSwapG', label: 'Purga por troca de cor', unit: 'g', example: '5' },
  { key: 'laborRatePerHour', label: 'Valor da hora de mão de obra', unit: 'R$/h', example: '25,00' },
  { key: 'failureRate', label: 'Taxa de falha', unit: '%', example: '5' },
  { key: 'defaultTaxRate', label: 'Imposto sobre a venda', unit: '%', example: '0' },
] as const;

type Field = (typeof fields)[number]['key'];

const printerOptions: SelectOption[] = [
  ...Array.from(new Set(PRINTERS.map(({ brand }) => brand)), (brand) => ({
    label: brand,
    options: PRINTERS.filter((printer) => printer.brand === brand)
      .map(({ id, model }) => ({ value: id, label: model })),
  })),
  { value: 'outra', label: 'Outra' },
];

export default function ParamsPage() {
  const router = useRouter();
  const params = useAppStore((state) => state.params);
  const updateParams = useAppStore((state) => state.updateParams);
  const [printer, setPrinter] = useState<string>();
  const [edits, setEdits] = useState<Partial<Record<Field, string>>>({});
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const printerId = printer ?? params.printerId ?? '';

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid: Partial<Record<Field, string>> = {};
    const changes = Object.fromEntries(
      fields.filter(({ key }) => key !== 'customPowerW' || printerId === 'outra').map(({ key, unit }) => {
        const draft = edits[key];
        if (draft === undefined) return [key, params[key]];

        const value = parseParameterNumber(draft, unit === '%');
        if (draft.trim() && value === null) invalid[key] = 'Informe um número válido.';
        return [key, key === 'defaultTaxRate' ? value ?? 0 : value];
      }),
    );
    const parsed = paramsSchema.safeParse({ ...params, ...changes, printerId: printerId || null });
    if (!parsed.success) {
      for (const { path } of parsed.error.issues) {
        const key = path[0];
        if (fields.some((field) => field.key === key)) invalid[key as Field] ??= 'Revise o valor informado.';
      }
      setErrors(invalid);
      return;
    }
    if (Object.keys(invalid).length) {
      setErrors(invalid);
      return;
    }

    updateParams({ ...parsed.data, energyPriceEdited: edits.energyPricePerKwh === undefined ? params.energyPriceEdited : true });
    router.push('/');
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Parâmetros</h1>
        <nav aria-label="Atalhos" className={styles.links}><Link href="/">Calcular</Link></nav>
      </header>
      <GlassCard title="Parâmetros de impressão">
        <form onSubmit={save}>
          <Select label="Impressora" options={printerOptions} placeholder="Escolher impressora"
            value={printerId} onChange={(event) => setPrinter(event.currentTarget.value)} />
          {fields.filter(({ key }) => key !== 'customPowerW' || printerId === 'outra').map(({ key, label, unit, example }) => (
            <NumberField key={key} label={label} unit={unit} placeholder={example}
              value={edits[key] ?? formatNumericInput(params[key], unit === '%')} error={errors[key]}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setEdits((current) => ({ ...current, [key]: value }));
                setErrors((current) => ({ ...current, [key]: undefined }));
              }}
            />
          ))}
          <div className={styles.actions}><Button type="submit">Salvar parâmetros</Button></div>
        </form>
      </GlassCard>
    </main>
  );
}
