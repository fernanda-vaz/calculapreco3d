'use client';

import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { FieldHint } from '@/components/ui/FieldMessage';
import { GlassCard } from '@/components/ui/GlassCard';
import { NumberField } from '@/components/ui/NumberField';
import { Pill } from '@/components/ui/Pill';
import { Select, type SelectOption } from '@/components/ui/Select';
import { ENERGY_TARIFFS } from '@/domain/energyTariffs';
import { formatIsoMonth } from '@/domain/format';
import { CUSTOM_PRINTER_ID, CUSTOM_PRINTER_LABEL, POWER_BASIS_LABELS, PRINTERS } from '@/domain/printers';
import type { EnergyTariff } from '@/domain/types';
import { PrintLink } from '@/features/report/PrintLink';
import { formatNumericInput } from '@/forms/numberInput';
import { BackupControls } from './BackupControls';
import { useParamsForm } from './useParamsForm';
import styles from './parameters.module.css';

/** Select value for "no state": the tariff is typed from the user's own bill. */
const MANUAL_TARIFF = 'sem-estado';

const stateOptions: SelectOption[] = [
  { value: MANUAL_TARIFF, label: 'Informar tarifa manualmente' },
  ...ENERGY_TARIFFS.map(({ uf, name }) => ({ value: uf, label: `${name} (${uf})` })),
];

const printerOptions: SelectOption[] = [
  ...Array.from(new Set(PRINTERS.map(({ brand }) => brand)), (brand) => ({
    label: brand,
    options: PRINTERS.filter((printer) => printer.brand === brand)
      .map(({ id, model }) => ({ value: id, label: model })),
  })),
  { value: CUSTOM_PRINTER_ID, label: CUSTOM_PRINTER_LABEL },
];

/** The catalog note only describes a value that still comes from the catalog. */
function energyHint(tariff: EnergyTariff | undefined, edited: boolean): string {
  if (!tariff) return 'Escolha um estado para usar a média do catálogo ou informe o valor por kWh da sua conta.';
  if (edited) return `Valor alterado por você. Não é mais a média de ${tariff.name} do catálogo.`;
  return `Média do estado sem impostos (ANEEL, ${formatIsoMonth(tariff.referenceDate)}). Confira o valor por kWh na sua conta.`;
}

export function SettingsScreen() {
  const form = useParamsForm();
  const { tariff, selectedPrinter, energyEdited } = form;

  return (
    <PageShell title="Parâmetros" actions={<PrintLink hint="O relatório usa os parâmetros salvos." />}>
      <GlassCard title="Parâmetros de impressão">
        <FieldHint>
          Tudo o que você preenche aqui fica salvo automaticamente neste navegador e vale para todas as peças.
        </FieldHint>
        <Select label="Estado" options={stateOptions} placeholder="Escolher estado"
          value={form.stateUf ?? (form.manualTariff ? MANUAL_TARIFF : '')}
          onChange={({ currentTarget: { value } }) => {
            if (value === MANUAL_TARIFF) form.chooseManualTariff();
            else form.chooseState(value);
          }} />
        <Select label="Impressora" options={printerOptions} placeholder="Escolher impressora"
          value={form.printerId} onChange={(event) => form.choosePrinter(event.currentTarget.value)} />
        {selectedPrinter && (
          <>
            <NumberField label="Potência média" unit="W" value={formatNumericInput(selectedPrinter.avgPowerW)} readOnly
              hint="Média para PLA. PETG e ABS consomem mais." />
            <p className={styles.hint}>
              Base: {POWER_BASIS_LABELS[selectedPrinter.basis]}. <a href={selectedPrinter.sourceUrl}>Fonte da potência</a>
            </p>
          </>
        )}
        {form.fields.map((field) => {
          const isEnergy = field.key === 'energyPricePerKwh';
          return (
            <div key={field.key}>
              <NumberField label={field.label} unit={field.unit} placeholder={field.example}
                required={field.customPrinterOnly}
                hint={isEnergy ? energyHint(tariff, energyEdited) : field.hint}
                value={form.valueOf(field)}
                error={form.errorOf(field)}
                onChange={(event) => form.change(field, event.currentTarget.value)}
                onBlur={() => form.settle(field)}
              />
              {isEnergy && tariff && (
                <div className={styles.actions}>
                  {energyEdited && <Pill tone="warning">Tarifa alterada</Pill>}
                  <a className={styles.hint} href={tariff.sourceUrl}>Fonte da tarifa</a>
                  <Button variant="secondary" disabled={!energyEdited} onClick={form.restoreCatalogPrice}>
                    Restaurar tarifa do catálogo
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </GlassCard>
      <BackupControls onChange={form.discardEdits} />
    </PageShell>
  );
}
