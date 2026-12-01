'use client';

import { useState } from 'react';
import { DEFAULT_MARGIN_PERCENT, isValidMarginPercent } from '@/forms/numberInput';
import { NumberField } from '@/components/ui/NumberField';

type MarginFieldProps = {
  id?: string;
  name?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
};

export function MarginField({ value, onValueChange, ...props }: MarginFieldProps) {
  const [draft, setDraft] = useState(DEFAULT_MARGIN_PERCENT);
  const current = value ?? draft;
  const valid = isValidMarginPercent(current);

  return (
    <NumberField
      {...props}
      label="Lucro desejado (%)"
      hint="Deve ser maior que 10%"
      error={valid ? undefined : 'Informe um lucro maior que 10% e menor que 100%.'}
      required
      value={current}
      onChange={(event) => {
        const next = event.currentTarget.value;
        setDraft(next);
        onValueChange?.(next);
      }}
    />
  );
}
