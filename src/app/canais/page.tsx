'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { Pill } from '../../components/ui/Pill';
import { Toast } from '../../components/ui/Toast';
import { draftFromChannel, type ChannelDraft } from '../../domain/channelDraft';
import { CHANNEL_FEES_REFERENCE_DATE } from '../../domain/defaults';
import { formatFeeTierRange } from '../../domain/feeTiers';
import { formatBRL, formatPercent } from '../../domain/format';
import type { Channel } from '../../domain/types';
import { appStore, useAppStore } from '../../store/useAppStore';
import calculatorStyles from '../../components/calculator/calculator.module.css';
import { ChannelEditor } from './ChannelEditor';
import styles from './channels.module.css';

const referenceDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
  .format(new Date(`${CHANNEL_FEES_REFERENCE_DATE}T00:00:00Z`));

export default function ChannelsPage() {
  const channels = useAppStore((state) => state.channels);
  const [editing, setEditing] = useState<ChannelDraft | null>(null);
  const [notification, setNotification] = useState('');

  function newChannel() {
    const id = crypto.randomUUID();
    setEditing({
      id,
      name: '',
      enabled: true,
      kind: 'marketplace',
      tiers: [{ id: crypto.randomUUID(), minPrice: '0', maxPrice: '', commission: '0', fixedFee: '0' }],
    });
  }

  function saveChannel(channel: Channel) {
    const state = appStore.getState();
    const existing = state.channels.some(({ id }) => id === channel.id);
    state.setChannels(existing
      ? state.channels.map((item) => item.id === channel.id ? channel : item)
      : [...state.channels, channel]);
    setEditing(null);
    setNotification('Canal salvo.');
  }

  function toggleChannel(id: string) {
    const state = appStore.getState();
    state.setChannels(state.channels.map((channel) =>
      channel.id === id ? { ...channel, enabled: !channel.enabled } : channel,
    ));
  }

  return (
    <main className={calculatorStyles.page}>
      <header className={calculatorStyles.header}>
        <h1>Canais</h1>
        <nav aria-label="Atalhos" className={calculatorStyles.links}>
          <Link href="/">Calcular</Link>
          <Link href="/parametros">Parâmetros</Link>
        </nav>
        <p className={styles.help}>
          Última conferência das taxas padrão em <time dateTime={CHANNEL_FEES_REFERENCE_DATE}>{referenceDate}</time>.
        </p>
        <div><Button onClick={newChannel}>Criar canal</Button></div>
      </header>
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
            <Button variant="secondary" aria-label={`Editar ${channel.name}`}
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
        {editing && <ChannelEditor key={editing.id} initial={editing} onSave={saveChannel} />}
      </BottomSheet>
      {notification && (
        <div className={styles.notification}><Toast message={notification} onDismiss={() => setNotification('')} /></div>
      )}
    </main>
  );
}
