'use client';

import { useState } from 'react';
import { PageShell } from '@/components/layout/PageShell';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { Pill } from '@/components/ui/Pill';
import { ToastRegion } from '@/components/ui/ToastRegion';
import { CHANNEL_FEES_REFERENCE_DATE } from '@/domain/defaults';
import { formatFeeTierRange } from '@/domain/feeTiers';
import { formatBRL, formatIsoDate, formatPercent } from '@/domain/format';
import type { Channel } from '@/domain/types';
import { draftFromChannel, emptyChannelDraft, type ChannelDraft } from '@/forms/channelDraft';
import { useToast } from '@/hooks/useToast';
import { createId } from '@/store/ids';
import { useAppStore } from '@/store/useAppStore';
import { ChannelEditor } from './ChannelEditor';
import styles from './channels.module.css';

export function ChannelsScreen() {
  const channels = useAppStore((state) => state.channels);
  const saveChannel = useAppStore((state) => state.saveChannel);
  const toggleChannel = useAppStore((state) => state.toggleChannel);
  const [editing, setEditing] = useState<ChannelDraft | null>(null);
  const toast = useToast();

  function save(channel: Channel) {
    saveChannel(channel);
    setEditing(null);
    toast.show('Canal salvo.');
  }

  return (
    <PageShell title="Canais" actions={
      <>
        <p className={styles.help}>
          Última conferência das taxas padrão em{' '}
          <time dateTime={CHANNEL_FEES_REFERENCE_DATE}>{formatIsoDate(CHANNEL_FEES_REFERENCE_DATE)}</time>.
        </p>
        <div><Button onClick={() => setEditing(emptyChannelDraft(createId(), createId()))}>Criar canal</Button></div>
      </>
    }>
      {channels.map((channel) => (
        <GlassCard title={channel.name} key={channel.id}>
          <div className={styles.channelHeader}>
            <Pill tone={channel.enabled ? 'positive' : 'neutral'}>{channel.enabled ? 'Ativo' : 'Inativo'}</Pill>
            <span className={styles.help}>{channel.kind === 'marketplace' ? 'Marketplace' : 'Presencial'}</span>
          </div>
          <dl className={styles.ranges}>
            {channel.tiers.map((tier) => (
              <div key={tier.id}>
                <dt>{formatFeeTierRange(tier)}</dt>
                <dd>{formatPercent(tier.commission)} de comissão · {formatBRL(tier.fixedFee)} de taxa fixa</dd>
              </div>
            ))}
          </dl>
          {channel.note && <p className={styles.help}>{channel.note}</p>}
          <div className={styles.actions}>
            <Button variant="secondary" aria-label={`Editar taxas de ${channel.name}`}
              onClick={() => setEditing(draftFromChannel(channel))}>
              Editar taxas
            </Button>
            <Button variant="secondary" aria-label={`${channel.enabled ? 'Desativar' : 'Ativar'} ${channel.name}`}
              onClick={() => toggleChannel(channel.id)}>
              {channel.enabled ? 'Desativar' : 'Ativar'}
            </Button>
          </div>
        </GlassCard>
      ))}
      <BottomSheet title={editing?.name ? 'Editar canal' : 'Novo canal'} open={editing !== null}
        onClose={() => setEditing(null)}>
        {editing && <ChannelEditor key={editing.id} initial={editing} onSave={save} />}
      </BottomSheet>
      <ToastRegion {...toast} />
    </PageShell>
  );
}
