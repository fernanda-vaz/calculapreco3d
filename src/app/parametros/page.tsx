'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ENERGY_TARIFFS } from '../../domain/energyTariffs';
import { formatNumericInput, parseParameterNumber } from '../../domain/fieldValues';
import { formatIsoMonth } from '../../domain/format';
import { energyDefaultsForState, findPrinter } from '../../domain/parameterCatalog';
import { PRINTERS } from '../../domain/printers';
import { paramsSchema } from '../../store/schema';
import { useAppStore } from '../../store/useAppStore';
import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { PrintLink } from '../../components/report/PrintLink';
import { NumberField } from '../../components/ui/NumberField';
import { Pill } from '../../components/ui/Pill';
import { Select, type SelectOption } from '../../components/ui/Select';
import styles from '../../components/calculator/calculator.module.css';
import { BackupControls } from './BackupControls';
import parameterStyles from './parameters.module.css';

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

const stateOptions: SelectOption[] = [
  { value: 'sem-estado', label: 'Informar tarifa manualmente' },
  ...ENERGY_TARIFFS.map(({ uf, name }) => ({ value: uf, label: `${name} (${uf})` })),
];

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
  const [stateUf, setStateUf] = useState<string | null>();
  const [useCatalogPrice, setUseCatalogPrice] = useState(false);
  const [edits, setEdits] = useState<Partial<Record<Field, string>>>({});
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const form = useRef<HTMLFormElement>(null);
  const focusInvalid = useRef(false);
  const printerId = printer ?? params.printerId ?? '';
  const currentUf = stateUf === undefined ? params.stateUf : stateUf;
  const tariff = ENERGY_TARIFFS.find(({ uf }) => uf === currentUf);
  const selectedPrinter = findPrinter(printerId);
  const energy = useCatalogPrice ? energyDefaultsForState(currentUf) : params;
  const editableFields = fields.filter(({ key }) => key !== 'customPowerW' || printerId === 'outra');
  const energyEdited = edits.energyPricePerKwh !== undefined || energy.energyPriceEdited;
  // The catalog note only describes a value that still comes from the catalog.
  const energyHint = !tariff
    ? 'Escolha um estado para usar a média do catálogo ou informe o valor por kWh da sua conta.'
    : energyEdited
      ? `Valor alterado por você. Não é mais a média de ${tariff.name} do catálogo.`
      : `Média do estado sem impostos (ANEEL, ${formatIsoMonth(tariff.referenceDate)}). Confira o valor por kWh na sua conta.`;

  // After a refused save, focus goes to the first invalid field, which reads its error.
  useEffect(() => {
    if (!focusInvalid.current) return;
    focusInvalid.current = false;
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function clearDraft() {
    setPrinter(undefined);
    setStateUf(undefined);
    setUseCatalogPrice(false);
    setEdits({});
    setErrors({});
  }

  function restoreCatalogPrice() {
    setUseCatalogPrice(true);
    setEdits((current) => ({ ...current, energyPricePerKwh: undefined }));
    setErrors((current) => ({ ...current, energyPricePerKwh: undefined }));
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid: Partial<Record<Field, string>> = {};
    const changes = Object.fromEntries(
      editableFields.map(({ key, unit }) => {
        const draft = edits[key];
        if (draft === undefined) return [key, key === 'energyPricePerKwh' ? energy.energyPricePerKwh : params[key]];

        const value = parseParameterNumber(draft, unit === '%');
        if (draft.trim() && value === null) invalid[key] = 'Informe um número válido.';
        return [key, key === 'defaultTaxRate' ? value ?? 0 : value];
      }),
    );
    if (printerId === 'outra' && changes.customPowerW == null) {
      invalid.customPowerW ??= 'Informe a potência média da impressora.';
    }
    const parsed = paramsSchema.safeParse({
      ...params, ...changes, printerId: printerId || null, stateUf: currentUf, energyPriceEdited: energyEdited,
    });
    if (!parsed.success) {
      for (const { path } of parsed.error.issues) {
        const key = path[0];
        if (fields.some((field) => field.key === key)) invalid[key as Field] ??= 'Revise o valor informado.';
      }
      focusInvalid.current = true;
      setErrors(invalid);
      return;
    }
    if (Object.keys(invalid).length) {
      focusInvalid.current = true;
      setErrors(invalid);
      return;
    }

    updateParams(parsed.data);
    router.push('/');
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Parâmetros</h1>
        <PrintLink hint="O relatório usa os parâmetros salvos." />
      </header>
      <GlassCard title="Parâmetros de impressão">
        <form ref={form} noValidate onSubmit={save}>
          <Select label="Estado" options={stateOptions} placeholder="Escolher estado"
            value={currentUf ?? (stateUf === null || params.energyPricePerKwh !== null ? 'sem-estado' : '')}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setStateUf(value === 'sem-estado' ? null : value);
              restoreCatalogPrice();
            }} />
          <Select label="Impressora" options={printerOptions} placeholder="Escolher impressora"
            value={printerId} onChange={(event) => setPrinter(event.currentTarget.value)} />
          {selectedPrinter && (
            <>
              <NumberField label="Potência média" unit="W" value={formatNumericInput(selectedPrinter.avgPowerW)} readOnly
                hint="Média para PLA. PETG e ABS consomem mais." />
              <p className={parameterStyles.hint}>
                Base: {selectedPrinter.basis}. <a href={selectedPrinter.sourceUrl}>Fonte da potência</a>
              </p>
            </>
          )}
          {editableFields.map(({ key, label, unit, example }) => (
            <div key={key}>
              <NumberField label={label} unit={unit} placeholder={example}
                required={key === 'customPowerW'}
                hint={key === 'energyPricePerKwh' ? energyHint : undefined}
                value={edits[key] ?? formatNumericInput(key === 'energyPricePerKwh' ? energy.energyPricePerKwh : params[key], unit === '%')}
                error={errors[key]}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setEdits((current) => ({ ...current, [key]: value }));
                  setErrors((current) => ({ ...current, [key]: undefined }));
                }}
              />
              {key === 'energyPricePerKwh' && tariff && (
                <div className={parameterStyles.actions}>
                  {energyEdited && <Pill tone="warning">Tarifa alterada</Pill>}
                  <a className={parameterStyles.hint} href={tariff.sourceUrl}>Fonte da tarifa</a>
                  <Button variant="secondary" disabled={!energyEdited} onClick={restoreCatalogPrice}>
                    Restaurar tarifa do catálogo
                  </Button>
                </div>
              )}
            </div>
          ))}
          <div className={styles.actions}><Button type="submit">Salvar parâmetros</Button></div>
        </form>
      </GlassCard>
      <BackupControls onChange={clearDraft} />
    </main>
  );
}
