'use client';

import { useState } from 'react';
import { ENERGY_TARIFFS } from '@/domain/energyTariffs';
import { energyDefaultsForState, findPrinter } from '@/domain/parameterCatalog';
import { CUSTOM_PRINTER_ID } from '@/domain/printers';
import type { Params } from '@/domain/types';
import { formatNumericInput, parseParameterNumber } from '@/forms/numberInput';
import { paramsSchema } from '@/store/schema';
import { useAppStore } from '@/store/useAppStore';

type NumericParam =
  | 'energyPricePerKwh' | 'customPowerW' | 'printerCost' | 'printerLifeHours' | 'filamentPricePerKg'
  | 'purgePerColorSwapG' | 'laborRatePerHour' | 'failureRate' | 'defaultTaxRate';

export type ParamField = {
  key: NumericParam;
  label: string;
  unit: string;
  /** Example from the spreadsheet, shown only as a placeholder (section 4.1). */
  example: string;
  /** A rate is typed as a percentage and stored from 0 to 1. */
  percent?: true;
  /** Value saved when the field is left empty; without it, empty means "not filled yet". */
  whenEmpty?: number;
  /** Shown only while the printer is "Outra". */
  customPrinterOnly?: true;
  hint?: string;
};

const FIELDS: readonly ParamField[] = [
  { key: 'energyPricePerKwh', label: 'Preço da energia', unit: 'R$/kWh', example: '0,80' },
  {
    key: 'customPowerW', label: 'Potência média', unit: 'W', example: '350',
    customPrinterOnly: true, hint: 'Obrigatória com a opção Outra.',
  },
  { key: 'printerCost', label: 'Custo da impressora', unit: 'R$', example: '4249,00' },
  { key: 'printerLifeHours', label: 'Vida útil', unit: 'h', example: '5000' },
  { key: 'filamentPricePerKg', label: 'Preço do filamento', unit: 'R$/kg', example: '120,00' },
  { key: 'purgePerColorSwapG', label: 'Purga por troca de cor', unit: 'g', example: '5' },
  { key: 'laborRatePerHour', label: 'Valor da hora de mão de obra', unit: 'R$/h', example: '25,00' },
  { key: 'failureRate', label: 'Taxa de falha', unit: '%', example: '5', percent: true },
  { key: 'defaultTaxRate', label: 'Imposto sobre a venda', unit: '%', example: '0', percent: true, whenEmpty: 0 },
];

type Texts = Partial<Record<NumericParam, string>>;

/**
 * The parameters form. Every valid value goes to the store, which persists it in this browser right away;
 * an invalid value shows an error and leaves the last valid one saved.
 */
export function useParamsForm() {
  const params = useAppStore((state) => state.params);
  const updateParams = useAppStore((state) => state.updateParams);
  // Text being typed stays local, so a partial value such as "1," is not reformatted mid-typing.
  const [edits, setEdits] = useState<Texts>({});
  const [errors, setErrors] = useState<Texts>({});
  const [manualTariff, setManualTariff] = useState(false);
  const tariff = ENERGY_TARIFFS.find(({ uf }) => uf === params.stateUf);
  const customPrinter = params.printerId === CUSTOM_PRINTER_ID;

  function forget(key: NumericParam) {
    setEdits((current) => ({ ...current, [key]: undefined }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function fail(key: NumericParam, message: string) {
    setErrors((current) => ({ ...current, [key]: message }));
  }

  function change(field: ParamField, text: string) {
    const { key } = field;
    setEdits((current) => ({ ...current, [key]: text }));
    const typed = parseParameterNumber(text, field.percent);
    if (text.trim() && typed === null) return fail(key, 'Informe um número válido.');

    const value = typed ?? field.whenEmpty ?? null;
    const changes: Partial<Params> = { [key]: value };
    if (key === 'energyPricePerKwh') changes.energyPriceEdited = tariff !== undefined && value !== tariff.avgPricePerKwh;
    if (!paramsSchema.safeParse({ ...params, ...changes }).success) return fail(key, 'Revise o valor informado.');

    setErrors((current) => ({ ...current, [key]: undefined }));
    updateParams(changes);
  }

  return {
    fields: FIELDS.filter((field) => !field.customPrinterOnly || customPrinter),
    tariff,
    selectedPrinter: findPrinter(params.printerId),
    printerId: params.printerId ?? '',
    stateUf: params.stateUf,
    /** True once the user picked "informar manualmente" or already has a price without a state. */
    manualTariff: manualTariff || (params.stateUf === null && params.energyPricePerKwh !== null),
    energyEdited: params.energyPriceEdited,
    valueOf: (field: ParamField) => edits[field.key] ?? formatNumericInput(params[field.key], field.percent),
    errorOf: (field: ParamField) => errors[field.key],
    change,
    /** Once a valid value is saved and the field loses focus, it shows the value in the app's own format. */
    settle: (field: ParamField) => {
      if (!errors[field.key]) forget(field.key);
    },
    choosePrinter: (printerId: string) => updateParams({ printerId }),
    chooseState: (stateUf: string) => {
      forget('energyPricePerKwh');
      setManualTariff(false);
      updateParams(energyDefaultsForState(stateUf));
    },
    /** Keeps the typed price and only drops the state it was attributed to. */
    chooseManualTariff: () => {
      forget('energyPricePerKwh');
      setManualTariff(true);
      updateParams({ stateUf: null, energyPriceEdited: false });
    },
    restoreCatalogPrice: () => {
      forget('energyPricePerKwh');
      updateParams(energyDefaultsForState(params.stateUf));
    },
    /** Drops every text still being typed, after the saved data was replaced from outside the form. */
    discardEdits: () => {
      setEdits({});
      setErrors({});
      setManualTariff(false);
    },
  };
}
