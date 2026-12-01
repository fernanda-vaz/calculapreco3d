'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { DEFAULT_PARAMS } from '@/domain/defaults';
import { exportBackup, importBackup } from '@/store/backup';
import type { SavedState } from '@/store/schema';
import { useAppStore } from '@/store/useAppStore';
import styles from './parameters.module.css';

type PendingChange = { action: 'reset' } | { action: 'import'; state: SavedState };

export function BackupControls({ onChange }: { onChange: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingChange | null>(null);
  const [reading, setReading] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean }>();
  const params = useAppStore((state) => state.params);
  const channels = useAppStore((state) => state.channels);
  const pieces = useAppStore((state) => state.pieces);
  const replaceSavedState = useAppStore((state) => state.replaceSavedState);
  const updateParams = useAppStore((state) => state.updateParams);

  function download() {
    const blob = new Blob([exportBackup({ params, channels, pieces })], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'calculapreco3d-backup.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function read(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    setReading(true);
    setFeedback(undefined);
    try {
      setPending({ action: 'import', state: importBackup(await file.text()) });
    } catch {
      setFeedback({ message: 'Arquivo inválido. Escolha um backup JSON do Calcula preço 3D.', error: true });
    } finally {
      setReading(false);
    }
  }

  function apply() {
    if (!pending) return;
    if (pending.action === 'import') {
      replaceSavedState(pending.state);
      setFeedback({ message: 'Backup importado.', error: false });
    } else {
      updateParams(DEFAULT_PARAMS);
      setFeedback({ message: 'Parâmetros padrão restaurados.', error: false });
    }
    onChange();
    setPending(null);
  }

  const importing = pending?.action === 'import';
  return (
    <GlassCard title="Backup e padrões">
      <p className={styles.hint}>O backup inclui os parâmetros, canais e peças salvos neste navegador.</p>
      <div className={styles.actions}>
        <Button variant="secondary" onClick={download}>Exportar JSON</Button>
        <Button variant="secondary" disabled={reading} onClick={() => input.current?.click()}>Importar JSON</Button>
        <Button variant="secondary" disabled={reading} onClick={() => setPending({ action: 'reset' })}>Restaurar padrões</Button>
      </div>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={read} />
      {feedback && (
        <p className={feedback.error ? styles.error : styles.feedback} role={feedback.error ? 'alert' : 'status'}>
          {feedback.message}
        </p>
      )}
      <BottomSheet open={Boolean(pending)} title={importing ? 'Importar backup' : 'Restaurar parâmetros'}
        onClose={() => setPending(null)}>
        <p>{importing
          ? 'O arquivo substituirá os parâmetros, canais e peças salvos neste navegador.'
          : 'Os parâmetros de impressão voltarão aos valores iniciais.'}</p>
        <div className={styles.actions}>
          <Button onClick={apply}>{importing ? 'Substituir dados' : 'Restaurar parâmetros'}</Button>
          <Button variant="secondary" onClick={() => setPending(null)}>Cancelar</Button>
        </div>
      </BottomSheet>
    </GlassCard>
  );
}
