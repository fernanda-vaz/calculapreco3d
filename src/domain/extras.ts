import type { ExtraItem } from './types';

/** `extraId` of a material typed by the user instead of picked from the catalog. */
export const CUSTOM_EXTRA_ID = 'outro';
export const CUSTOM_EXTRA_LABEL = 'Outro';

/** How the cost of one item is counted, shown next to its quantity. */
export const EXTRA_UNIT_LABELS: Record<ExtraItem['unit'], string> = {
  unidade: 'un.',
  aplicacao: 'aplic.',
};

export const EXTRAS: readonly ExtraItem[] = [
  { id: 'caixa-de-papelao', name: 'Caixa de papelão', group: 'embalagem', unit: 'unidade' },
  { id: 'envelope-de-seguranca-ou-saco-de-envio', name: 'Envelope de segurança ou saco de envio', group: 'embalagem', unit: 'unidade' },
  { id: 'saquinho-plastico-ou-zip', name: 'Saquinho plástico ou zip', group: 'embalagem', unit: 'unidade' },
  { id: 'plastico-bolha-ou-enchimento', name: 'Plástico bolha ou enchimento', group: 'embalagem', unit: 'aplicacao' },
  { id: 'fita-adesiva', name: 'Fita adesiva', group: 'embalagem', unit: 'aplicacao' },
  { id: 'tag-adesivo-da-marca-ou-cartao-de-agradecimento', name: 'Tag, adesivo da marca ou cartão de agradecimento', group: 'embalagem', unit: 'unidade' },
  { id: 'ima-neodimio', name: 'Ímã de neodímio', group: 'ferragens', unit: 'unidade' },
  { id: 'inserto-roscado-de-latao', name: 'Inserto roscado de latão', group: 'ferragens', unit: 'unidade' },
  { id: 'parafuso-e-porca', name: 'Parafuso e porca', group: 'ferragens', unit: 'unidade' },
  { id: 'argola-ou-corrente-de-chaveiro', name: 'Argola ou corrente de chaveiro', group: 'ferragens', unit: 'unidade' },
  { id: 'rolamento', name: 'Rolamento', group: 'ferragens', unit: 'unidade' },
  { id: 'led-modulo-de-luz-ou-vela-eletronica', name: 'LED, módulo de luz ou vela eletrônica', group: 'ferragens', unit: 'unidade' },
  { id: 'pilha-ou-bateria', name: 'Pilha ou bateria', group: 'ferragens', unit: 'unidade' },
  { id: 'mecanismo-de-relogio', name: 'Mecanismo de relógio', group: 'ferragens', unit: 'unidade' },
  { id: 'palito-ou-haste-topper', name: 'Palito ou haste (topper)', group: 'ferragens', unit: 'unidade' },
  { id: 'pe-de-borracha-ou-feltro', name: 'Pé de borracha ou feltro', group: 'ferragens', unit: 'unidade' },
  { id: 'cola-instantanea-cianoacrilato', name: 'Cola instantânea (cianoacrilato)', group: 'adesivos', unit: 'aplicacao' },
  { id: 'cola-epoxi', name: 'Cola epóxi', group: 'adesivos', unit: 'aplicacao' },
  { id: 'cola-quente', name: 'Cola quente', group: 'adesivos', unit: 'aplicacao' },
  { id: 'fita-dupla-face', name: 'Fita dupla face', group: 'adesivos', unit: 'aplicacao' },
  { id: 'lixa', name: 'Lixa', group: 'acabamento', unit: 'aplicacao' },
  { id: 'primer', name: 'Primer', group: 'acabamento', unit: 'aplicacao' },
  { id: 'tinta-spray-ou-acrilica', name: 'Tinta spray ou acrílica', group: 'acabamento', unit: 'aplicacao' },
  { id: 'verniz', name: 'Verniz', group: 'acabamento', unit: 'aplicacao' },
  { id: 'massa-ou-resina-de-acabamento', name: 'Massa ou resina de acabamento', group: 'acabamento', unit: 'aplicacao' },
];
