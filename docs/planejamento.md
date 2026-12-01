# Calculadora de preço para peças 3D — planejamento

Nov 30, 2026 · @Fernanda

## 1. Visão geral

A aplicação recebe os dados de uma peça e mostra, para todos os canais de venda ao mesmo tempo, o preço mínimo (com 10% de lucro) e o preço indicado (com o lucro desejado). É um app web estático, sem login e sem backend, hospedado na Vercel e usado principalmente no celular.

A base de cálculo é a planilha [Calculadora de preço de peça 3D](https://docs.google.com/spreadsheets/d/1zDmr4ATpOAvtwNwyCwL5-Kv6RdueYBRF2jXhrYqt87M), com as abas Parâmetros, Taxas\_Marketplace e Calculadora. As fórmulas da seção 4 foram reconstruídas a partir dos valores da planilha e conferem com as quatro peças de exemplo.

O app melhora a planilha em três pontos:

- **Comparação entre canais.** A planilha calcula um canal por linha; o app calcula todos lado a lado.
- **Faixa de taxa automática.** Na planilha você escolhe a faixa (ex.: "Mercado Livre Clássico \<R$79") antes de saber o preço. O app descobre a faixa correta sozinho.
- **Preço mínimo.** A planilha só tem o preço sugerido; o app acrescenta o piso, que sempre garante 10% de lucro.

Fora do escopo da v1: login, banco de dados, sincronização entre aparelhos, cálculo de frete, integração com APIs dos marketplaces e gestão de estoque ou pedidos.

## 2. Design system

A linguagem visual é liquid glass sobre fundo escuro: superfícies translúcidas com desfoque, bordas claras finas e números grandes como protagonistas. O tema escuro é o único da v1; os tokens são semânticos para permitir um tema claro depois sem tocar nos componentes.

Cada uma das três referências contribui com uma parte do visual:

| Referência | O que entra no app |
| --- | --- |
| Rental Investment Dashboard | Painéis de vidro fosco sobre fundo índigo com brilhos violeta e ciano; títulos de seção entre colchetes; células de métrica separadas por fios finos; gráficos em ciano |
| Calculator Mobile App | Cartão de resultado em degradê coral com o valor grande em branco, etiqueta escura em pílula e botão circular na borda inferior; campos em lista com divisórias |
| Social Security Calculator | Linha de campo com rótulo à esquerda e valor em pílula contornada à direita; botão principal em pílula de largura total; barra de navegação com item ativo em círculo; resultados em contêiner arredondado contornado |

### 2.1 Princípios

1. **O número é o herói.** O preço indicado é o maior elemento da tela; todo o resto dá contexto a ele.
2. **Vidro em camadas, no máximo três.** Fundo, cartão e elemento flutuante (sheet, toast). Vidro sobre vidro sobre vidro perde legibilidade.
3. **Legibilidade antes do efeito.** Todo texto atinge contraste 4,5:1. Superfície com texto recebe uma película escura por baixo do vidro.
4. **Uma mão, um polegar.** Ações principais na metade inferior da tela; alvos de toque de 44 px no mínimo.

### 2.2 Cores

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg-base` | `#0D1230` | Fundo da página, índigo profundo |
| `--bg-blob-1` | `#7B4DFF` | Mancha desfocada violeta, canto superior esquerdo |
| `--bg-blob-2` | `#22C7E8` | Mancha desfocada ciano, centro direito |
| `--bg-blob-3` | `#E0406E` | Mancha desfocada magenta, canto inferior |
| `--glass-fill` | `rgba(255,255,255,0.08)` | Preenchimento de cartões |
| `--glass-fill-strong` | `rgba(255,255,255,0.14)` | Cartão em destaque, estados ativos |
| `--glass-tint` | `rgba(13,18,48,0.35)` | Película escura sob vidro que carrega texto |
| `--glass-border` | `rgba(255,255,255,0.18)` | Borda de 1 px e fios entre células |
| `--glass-highlight` | `rgba(255,255,255,0.28)` | Brilho interno no topo (inset 0 1px 0) |
| `--hero-from` | `#E0406E` | Início do degradê do cartão de resultado |
| `--hero-to` | `#EE6A3C` | Fim do degradê do cartão de resultado |
| `--hero-on` | `#FFFFFF` | Valor sobre o degradê, somente a partir de 24 px |
| `--text-primary` | `#F5F7FF` | Valores e títulos; preenchimento do botão principal |
| `--text-secondary` | `rgba(245,247,255,0.72)` | Rótulos e texto de apoio |
| `--text-muted` | `rgba(245,247,255,0.52)` | Unidades, placeholders |
| `--accent` | `#7CE7F2` | Foco, seleção e gráficos |
| `--accent-on` | `#06222A` | Texto sobre o acento |
| `--positive` | `#5EE6A8` | Lucro, margem atingida |
| `--warning` | `#FFC861` | Margem abaixo da desejada, faixa ajustada |
| `--negative` | `#FF7D8A` | Prejuízo, erro de validação |

O degradê coral é exclusivo do cartão de resultado; nenhum outro elemento o usa. Branco sobre ele tem contraste de 3,1:1 a 4,1:1, suficiente só para texto grande, então todo texto pequeno dentro do cartão vai em pílula com fundo `--bg-base`.

As manchas do fundo são três círculos com `filter: blur(120px)` e opacidade de 45%, fixos atrás do conteúdo. Cor nunca é o único sinal: lucro e prejuízo sempre levam ícone ou sinal de + e −.

### 2.3 Vidro, raio, sombra e movimento

| Token | Valor |
| --- | --- |
| `--blur-sm` / `--blur-md` / `--blur-lg` | 12 px / 24 px / 40 px |
| `--glass-saturate` | 160% |
| `--radius-sm` / `-md` / `-lg` / `-full` | 12 px (células de métrica) / 20 px (cartões) / 28 px (sheets e cartão de resultado) / 999 px (campos, botões e pills) |
| `--shadow-glass` | `0 8px 32px rgba(0,0,0,0.28)` |
| `--space-1` … `--space-7` | 4, 8, 12, 16, 24, 32, 48 px |
| `--motion-fast` / `--motion-base` | 120 ms / 200 ms, `cubic-bezier(0.2, 0.8, 0.2, 1)` |

Receita única do vidro, aplicada pela classe utilitária `.glass`:

```css
.glass {
  background: linear-gradient(var(--glass-tint), var(--glass-tint)), var(--glass-fill);
  backdrop-filter: blur(var(--blur-md)) saturate(var(--glass-saturate));
  border: 1px solid var(--glass-border);
  box-shadow: inset 0 1px 0 var(--glass-highlight), var(--shadow-glass);
  border-radius: var(--radius-md);
}
@supports not (backdrop-filter: blur(1px)) {
  .glass { background: rgba(22, 28, 48, 0.92); }
}
@media (prefers-reduced-transparency: reduce) {
  .glass { background: rgba(22, 28, 48, 0.96); backdrop-filter: none; }
}
```

Animações respeitam `prefers-reduced-motion`. Valores monetários que mudam fazem transição de 200 ms, sem contagem animada longa.

Movimento (decisão de 01/12/2026), todo em CSS e sem biblioteca de animação:

- **Entrada de tela.** O título desce e os cartões sobem para o lugar em sequência (`--motion-enter` de 520 ms, `--motion-stagger` de 70 ms entre cartões).
- **Resposta ao toque.** Botões, campos, abas e linhas de canal têm estados de hover, foco (halo `--shadow-focus`) e pressionado com transição de 120 a 200 ms.
- **Valor que muda.** O preço indicado, os preços por canal e o número do Stepper refazem uma animação curta de 200 ms a cada mudança; a barra de composição do custo anima a largura.
- **Elementos flutuantes.** O BottomSheet sobe da borda inferior, o Toast e as Pills entram com um leve salto (`--motion-spring`).
- **Fundo.** As três manchas derivam devagar (`--motion-drift`) e o degradê do cartão de resultado desliza lentamente.
- Com `prefers-reduced-motion`, todas as durações viram zero e os movimentos contínuos (manchas, degradê, ícone do estado vazio) ficam parados. Na impressão não há animação.

### 2.4 Tipografia

Fonte Geist para texto e Geist Mono para valores em tabelas, ambas via `next/font`. Todos os números usam `font-variant-numeric: tabular-nums`.

O título de cada tela (`h1`) usa a fonte de display Sora, também via `next/font`, em peso 700, centralizado, com tamanho fluido de 30 a 44 px (`--font-size-page-title`) e degradê de `--text-primary` para `--accent` no texto (classe `.page-title`). (Decisão de 01/12/2026.)

| Estilo | Tamanho / linha | Peso | Uso |
| --- | --- | --- | --- |
| `display` | 48 / 52 px | 600 | Preço indicado |
| `headline` | 28 / 34 px | 600 | Preço mínimo, totais |
| `title` | 20 / 26 px | 600 | Título de cartão e de tela |
| `body` | 16 / 24 px | 400 | Texto e campos |
| `label` | 13 / 16 px | 500 | Rótulo de campo, maiúsculas com tracking de 0,04 em |
| `caption` | 12 / 16 px | 400 | Unidades e observações |

Moeda sempre em `pt-BR` (`R$ 37,67`); o símbolo `R$` aparece em `--text-muted` e com metade do tamanho no estilo `display`.

### 2.5 Componentes

| Componente | Função | Notas |
| --- | --- | --- |
| `GlassCard` | Contêiner base | Variantes `default` e `strong`; título no estilo `label` entre colchetes, ex.: `[ CUSTO DA PEÇA ]` |
| `PriceHero` | Cartão em degradê `--hero-from` para `--hero-to` com o preço indicado em `display` | Pílula escura "PREÇO INDICADO" no topo; preço mínimo, canal e margem real em pílulas escuras abaixo do valor; botão circular branco de salvar sobreposto à borda inferior |
| `ChannelCard` | Uma linha por canal: nome, faixa aplicada, mínimo, indicado, lucro | Linhas dentro de um único contêiner contornado, separadas por fio; toque seleciona o canal e atualiza o `PriceHero` |
| `StatCell` | Célula de métrica: rótulo em cima, valor embaixo | Fio fino no topo e à esquerda, sem fundo; usada em grade de 2 ou 3 colunas |
| `CostBreakdownBar` | Barra empilhada com a composição do custo | Filamento, energia, depreciação, mão de obra, falhas |
| `NumberField` | Linha de campo: rótulo à esquerda, valor em pílula contornada à direita | Unidade dentro da pílula (ex.: `35 g`); `inputmode="decimal"`, aceita vírgula; fio divisório entre linhas |
| `Stepper` | − e + para inteiros | Trocas de cor |
| `MarginField` | Campo numérico "Lucro desejado (%)", obrigatório, valor inicial de 30% | Borda em `--accent` no foco. Helper text sempre visível: "Deve ser maior que 10%". Com 10% ou menos, borda e mensagem de erro em vermelho |
| `SegmentedControl` | Alternar entre 2 a 4 opções | Item ativo com `--glass-fill-strong` e sublinhado em `--accent` |
| `Button` | Ação | Primário: pílula preenchida em `--text-primary` com texto `--bg-base`, largura total no celular. Secundário: pílula contornada |
| `Pill` | Etiqueta de estado | Faixa aplicada, "ajustado para R$ 79" |
| `BottomSheet` | Edição de parâmetros e de canais | Raio `--radius-lg`, `--blur-lg` |
| `TabBar` | Navegação inferior flutuante em vidro | Calcular, Peças, Canais, Parâmetros; item ativo em círculo preenchido com `--text-primary` |
| `Toast` | Confirmação de salvar e erros | Some em 3 s |
| `EmptyState` | Lista de peças vazia | Ícone, uma frase e uma ação |

Os componentes Select e MultiSelect completam a lista: lista suspensa em pílula com opções agrupadas; no MultiSelect, cada item escolhido vira uma linha com quantidade, custo unitário e botão de remover. FeedbackForm e PrintReport estão descritos na seção 2.7. Todo componente interativo tem os estados padrão, pressionado, foco visível (anel de 2 px em `--accent`), desabilitado e erro.

### 2.6 Telas e layout

| Tela | Conteúdo |
| --- | --- |
| Calcular | Campos da peça, materiais extras, `PriceHero`, lista de `ChannelCard`, `CostBreakdownBar`, botão "Salvar peça" |
| Peças | Lista das peças salvas com preço indicado no canal preferido; abrir, duplicar, excluir; botão Imprimir ou salvar em PDF |
| Canais | Canais e faixas de taxa, editáveis; criar canal próprio |
| Parâmetros | Select de estado e preço do kWh, select de impressora, custo e vida útil, filamento, purga, falhas, mão de obra, imposto; exportar e importar JSON |

No celular (até 767 px) tudo fica em uma coluna com `TabBar` inferior e margens de 16 px. A partir de 1024 px a tela Calcular vira duas colunas: campos à esquerda (5/12) e resultados fixos à direita (7/12), com a navegação em uma barra lateral de vidro.

### 2.7 Relatório para impressão e formulário de feedback

**Relatório para impressão.** O botão "Imprimir ou salvar em PDF" (ícone Printer) fica nas telas Peças e Parâmetros; a tela Calcular tem "Imprimir esta peça". Ele abre a rota `/relatorio` e chama `window.print()`, o mesmo diálogo do Ctrl+P, onde a pessoa imprime ou salva o PDF no aparelho. O relatório tem identidade própria, pensada para papel:

| Elemento | Especificação |
| --- | --- |
| Página | A4 retrato, margens de 16 mm (`@page`), fundo branco, sem vidro, sem desfoque e sem manchas |
| Cores | Texto `#14182B`, texto de apoio `#5B6178`, fios `#D9DCE8`; o degradê coral aparece só em uma faixa de 4 px no topo de cada página |
| Cabeçalho | Nome do app, título "Relatório de preços" e data de emissão por extenso |
| Bloco de parâmetros | Grade de 3 colunas com rótulo em `label` e valor em `title`: estado e kWh, impressora e potência, custo e vida útil, filamento, purga, mão de obra, falha, imposto |
| Cartão da peça | Um por peça, com fio de contorno e raio de 12 px: nome em `title`; preço indicado em 28 px e preço mínimo ao lado; dados da peça; tabela de composição do custo; materiais extras; tabela de canais com mínimo, indicado, lucro e margem real |
| Quebra de página | `break-inside: avoid` em cada cartão; cabeçalho de tabela repetido se a tabela quebrar |
| Rodapé | Número da página, data de referência das taxas e da tarifa de energia, e o aviso de imposto quando estiver em 0% |

Navegação, TabBar, botões e o formulário de feedback não aparecem na impressão. A fonte continua Geist, com `tabular-nums` em todos os valores.

**Formulário de feedback.** Fica em uma seção no fim de todas as páginas, com a âncora `#feedback`. Um botão "Enviar feedback" (ícone ChatCircleText) no topo da tela rola suavemente até ela e leva o foco ao primeiro campo. Campos: tipo (SegmentedControl com Dúvida, Sugestão e Comentário), mensagem (obrigatória, de 10 a 2.000 caracteres) e e-mail para resposta (opcional). O cartão é um `GlassCard` com título `[ FALE COM A GENTE ]` e botão primário "Enviar". Estados: enviando (botão desabilitado com indicador), sucesso (Toast e campos limpos) e erro (mensagem em `--negative`, texto preservado).

## 3. Arquitetura

O app é 100% cliente: Next.js exportado como site estático, com os dados guardados no `localStorage` do navegador. Não há API própria, banco nem login. A única chamada externa é o envio do formulário de feedback ao Formspark, e a única variável de ambiente é o ID desse formulário.

### 3.1 Stack

| Camada | Escolha | Motivo |
| --- | --- | --- |
| Framework | Next.js (App Router) com `output: 'export'` | Nativo na Vercel e bem conhecido pelo Codex |
| Linguagem | TypeScript em modo `strict` | Erros de tipo aparecem antes do deploy |
| Estilo | Tailwind CSS v4 com os tokens da seção 2 como variáveis CSS | Uma única fonte de verdade para o visual |
| Estado | Zustand com middleware `persist` | Persistência em `localStorage` com pouco código |
| Validação | Zod | Valida formulários, dados salvos e JSON importado |
| Testes | Vitest e Testing Library | Regras de negócio testadas contra a planilha |
| Ícones | Phosphor Icons (@phosphor-icons/react) | Sua escolha; peso regular por padrão e fill no item ativo |

Nenhuma outra dependência entra sem aprovação. Sem biblioteca de componentes pronta: os 19 componentes das seções 2.5 e 2.7 são escritos no projeto.

### 3.2 Estrutura de pastas

Estrutura revisada em 01/12/2026, depois do code review: lógica de tela em hooks, uma pasta por funcionalidade e uma camada própria para a conversão de formulários.

```text
src/
  domain/        regras de negócio em funções puras, só com números: custo, preço, faixas, catálogos, formatação
  forms/         conversão entre o que é digitado (texto) e o modelo do domínio; mensagens de campo
  store/         estado (Zustand + persist), ações, schemas Zod, migração e backup
  hooks/         hooks compartilhados (useHydrated, useToast, useFocusAfterRender)
  components/
    ui/          componentes base, sem regra de negócio (Button, GlassCard, NumberField, Select, TabBar, BottomSheet…)
    layout/      casca de página (PageShell), avisos e leitura do estado salvo
  features/      uma pasta por funcionalidade, com componentes, hook da tela, estilos e testes
    calculator/  tela Calcular (usePieceDraft, PriceHero, ChannelCard, ExtrasPicker, simulação)
    pieces/      tela Peças
    channels/    tela Canais e editor de faixas
    settings/    tela Parâmetros (useParamsForm) e backup
    report/      relatório para impressão
    feedback/    botão e formulário de feedback (useFeedbackForm)
  app/           rotas do App Router; cada page.tsx só monta a tela da funcionalidade
  styles/        tokens.css, globals.css, print.css
```

A dependência é de mão única:

```text
app  →  features  →  components / hooks  →  store / forms  →  domain
```

- `domain` não importa React, store nem nada de fora da pasta.
- `forms` importa só de `domain`; `store` importa de `domain`.
- Componentes de `components/ui` não importam de `features`.
- Imports entre pastas usam o alias `@/` (por exemplo `@/domain/pricing`).

Todo cálculo fica em `src/domain`; componente não faz conta. A lógica de cada tela fica em um hook (`usePieceDraft`, `useParamsForm`, `useFeedbackForm`) e o componente só monta a interface.

### 3.3 Modelo de dados

```ts
type PowerBasis = 'fabricante' | 'terceiros' | 'estimativa';

type Printer = {
  id: string;                    // ex.: 'bambu-a1-mini'
  brand: string;
  model: string;
  avgPowerW: number;             // média imprimindo PLA
  basis: PowerBasis;
  sourceUrl: string;
};

// null = ainda não preenchido pelo usuário
type Params = {
  energyPricePerKwh: number | null;   // R$/kWh
  printerId: string | 'outra' | null; // id do catálogo ou 'outra'
  customPowerW: number | null;        // usado somente com 'outra'
  printerCost: number | null;         // R$
  printerLifeHours: number | null;    // h
  filamentPricePerKg: number | null;  // R$/kg
  purgePerColorSwapG: number | null;  // g por troca de cor
  laborRatePerHour: number | null;    // R$/h
  failureRate: number;                // 0..1, inicial 0.05
  defaultTaxRate: number;             // 0..1, inicial 0
};

// Params completos e com a potência já resolvida; é o que o domínio recebe
type ResolvedParams = {
  energyPricePerKwh: number;
  printerPowerW: number;
  printerCost: number;
  printerLifeHours: number;
  filamentPricePerKg: number;
  purgePerColorSwapG: number;
  laborRatePerHour: number;
  failureRate: number;
};

type FeeTier = {
  id: string;
  minPrice: number;              // inclusivo
  maxPrice: number | null;       // inclusivo; null = sem teto
  commission: number;            // 0..1
  fixedFee: number;              // R$
};

type Channel = {
  id: string;
  name: string;
  kind: 'marketplace' | 'presencial';
  enabled: boolean;
  tiers: FeeTier[];              // ordenadas por minPrice, sem buracos
  note?: string;
};

type Piece = {
  id: string;
  name: string;
  printHours: number;
  netWeightG: number;
  colorSwaps: number;
  postProcessMin: number;
  filamentPricePerKg?: number;   // sobrescreve o dos parâmetros
  margin: number;                // lucro desejado, 0..1, maior que 0.10
  taxRate: number;               // 0..1
  preferredChannelId?: string;
  updatedAt: string;             // ISO 8601
};
```

A função `resolveParams(params, printers)` devolve `ResolvedParams` ou a lista de campos que faltam. `computeCost` só aceita `ResolvedParams`, então nenhum cálculo roda com parâmetro vazio.

Tipos acrescentados para os catálogos de tarifas e de materiais extras:

```ts
type EnergyTariff = {
  uf: string;                    // 'DF'
  name: string;                  // 'Distrito Federal'
  avgPricePerKwh: number;        // média do estado, sem impostos
  referenceDate: string;         // '2026-11-27'
  sourceUrl: string;
};

type ExtraGroup = 'embalagem' | 'ferragens' | 'adesivos' | 'acabamento';

type ExtraItem = {
  id: string;                    // ex.: 'ima-neodimio'
  name: string;
  group: ExtraGroup;
  unit: 'unidade' | 'aplicacao';
};

type PieceExtra = {
  extraId: string | 'outro';
  customName?: string;           // somente com 'outro'
  quantity: number;              // maior que zero
  unitCost: number;              // em reais, maior ou igual a zero
};

// Campos novos em Params:
//   stateUf: string | null;                  // UF escolhida no select
//   energyPriceEdited: boolean;              // true se o usuário alterou o valor do catálogo
//   (nada sobre materiais extras: os custos ficam somente em Piece.extras)
// Campo novo em Piece:
//   extras: PieceExtra[];                    // vazio por padrão
```

### 3.4 Persistência e deploy

- O estado salvo fica na chave `preco3d:v1` e carrega um campo `version`. Mudança de formato exige função de migração e teste.
- Configuração (parâmetros e canais) é salva no navegador assim que cada valor válido é alterado, sem botão de salvar. Valor inválido mostra erro no campo e não substitui o último valor válido. (Decisão de 01/12/2026.)
- Os dados da peça na tela Calcular nunca ficam guardados entre uma peça e outra: o botão "Nova peça" limpa só esses campos (nome, tempo, peso, trocas, pós-processamento, filamento da peça, lucro desejado, que volta a 30%, e materiais extras), e sair da tela Calcular e voltar também recomeça a peça vazia. Peças salvas continuam na tela Peças. (Decisão de 01/12/2026.)
- Dado salvo que não passa no schema Zod é descartado e o app volta aos valores padrão, com aviso em `Toast`.
- A tela Parâmetros exporta e importa um arquivo JSON com tudo. É o backup e a forma de levar os dados do computador para o celular na v1.
- Valores monetários são calculados sem arredondar e arredondados para 2 casas apenas na exibição, como na planilha.
- Deploy: repositório no GitHub ligado à Vercel, preset Next.js, sem configuração extra. Cada pull request gera um preview para conferir no celular.

* O feedback é enviado do navegador por `fetch`, em POST com JSON e cabeçalho `Accept: application/json`, para `https://submit-form.com/<id-do-formulário>`, [como descreve a documentação do Formspark](https://documentation.formspark.io/examples/ajax.html). O ID vem de `NEXT_FORMSPARK_FORM_ID`, cadastrada na Vercel e incluída no bundle estático pelo `next.config.ts`. Um campo oculto `_gotcha` serve de armadilha contra spam. Não há SDK nem dependência nova.
* O relatório impresso é gerado no navegador a partir do estado salvo, com folha de estilo `@media print`; nada é enviado a servidor.

## 4. Regras de negócio

O custo da peça segue exatamente a planilha; o preço usa a mesma fórmula, com 10% de lucro fixo para o preço mínimo e o lucro desejado para o preço indicado. A única regra nova é a escolha automática da faixa de taxa (RN-08).

### 4.1 Parâmetros padrão

Quase todos os parâmetros começam vazios e são preenchidos pelo usuário. As exceções são a potência, que vem do catálogo de impressoras, e a taxa de falha, que começa em 5%. Enquanto houver parâmetro obrigatório vazio, a tela Calcular mostra um aviso com atalho para Parâmetros em vez dos preços.

| Parâmetro | Unidade | Como é preenchido | Valor inicial |
| --- | --- | --- | --- |
| Estado e preço da energia elétrica | reais por kWh | Select de estado preenche o campo com a média do catálogo de tarifas abaixo; o valor continua editável e o app marca quando foi alterado | Vazio |
| Impressora | lista | Select com o catálogo abaixo, agrupado por marca; "Outra" é sempre a última opção | Vazio |
| Potência média em operação | W | Automática ao escolher a impressora, exibida somente para leitura; com "Outra", aparece um campo para digitar | Do catálogo |
| Custo de aquisição da impressora | reais | Digitado pelo usuário | Vazio |
| Vida útil estimada da impressora | horas | Digitado pelo usuário | Vazio |
| Preço do filamento | reais por kg | Digitado pelo usuário | Vazio |
| Perda por troca de cor (purga) | g | Digitado pelo usuário; zero é aceito | Vazio |
| Valor da hora de mão de obra | reais por hora | Digitado pelo usuário | Vazio |
| Taxa de falha média de impressão | % | Pré-preenchido, editável | 5% |
| Imposto sobre a venda | % | Opcional, editável; enquanto for 0%, o app avisa que o imposto não está sendo considerado (RN-14) | 0% |

Os valores da planilha (0,80; 4.249,00; 5.000; 120,00; 5; 25,00) aparecem apenas como placeholder de exemplo nos campos, nunca como valor salvo.

**Catálogo de impressoras.** É um arquivo estático do app (`src/domain/printers.ts`), sem backend. Cada item tem marca, modelo, potência média imprimindo PLA, base do número e link da fonte. Abaixo do select o app mostra a potência aplicada e o aviso "média para PLA; PETG e ABS consomem mais".

| Marca | Modelo | Potência média, PLA (W) | Base | Fonte |
| --- | --- | --- | --- | --- |
| Bambu Lab | A1 mini | 80 | Medição do fabricante | [Bambu Lab Wiki](https://wiki.bambulab.com/en/general/power-consumption) |
| Bambu Lab | A1 | 95 | Medição do fabricante | [Bambu Lab Wiki](https://wiki.bambulab.com/en/general/power-consumption) |
| Bambu Lab | P1P | 110 | Medição do fabricante | [Bambu Lab Wiki](https://wiki.bambulab.com/en/general/power-consumption) |
| Bambu Lab | P1S | 105 | Medição do fabricante | [Bambu Lab Wiki](https://wiki.bambulab.com/en/general/power-consumption) |
| Bambu Lab | X1 Carbon | 105 | Medição do fabricante | [Bambu Lab Wiki](https://wiki.bambulab.com/en/general/power-consumption) |
| Bambu Lab | H2D | 197 | Medição do fabricante | [Bambu Lab Wiki](https://wiki.bambulab.com/en/general/power-consumption) |
| Creality | Ender 3 (V2, Neo, S1) | 125 | Medição de terceiros na Ender 3 original | [3DSolved](https://3dsolved.com/?p=1662) |
| Creality | Ender 3 V3 SE | 125 | Estimativa pela família Ender 3 | [Filamino](https://filamino.com/blog/3d-printer-electricity-cost) |
| Creality | Ender 3 V3 KE | 125 | Estimativa pela família Ender 3 | [Filamino](https://filamino.com/blog/3d-printer-electricity-cost) |
| Creality | K1 | 100 | Medição de terceiros | [Filamino](https://filamino.com/blog/3d-printer-electricity-cost) |
| Creality | K1C | 100 | Estimativa, mesmo valor da K1 | [Filamino](https://filamino.com/blog/3d-printer-electricity-cost) |
| Creality | K1 Max | 200 | Meio da faixa medida, 150 a 250 W | [Filamino](https://filamino.com/blog/3d-printer-electricity-cost) |
| Elegoo | Neptune 4 | 175 | Meio da faixa medida, 160 a 190 W | [raspberry.tips](https://raspberry.tips/en/3d-printing-cost-calculator) |
| Elegoo | Neptune 4 Pro | 158 | Meio da faixa medida, 124 a 192 W | [raspberry.tips](https://raspberry.tips/en/3d-printing-cost-calculator) |
| Elegoo | Centauri Carbon | 160 | Medição de terceiros | [Igor's Lab](https://www.igorslab.de/en/elegoo-centauri-carbon-3d-drucker-im-test/6/) |
| Anycubic | Kobra 2 | 163 | Medição de terceiros | [raspberry.tips](https://raspberry.tips/en/3d-printing-cost-calculator) |
| Anycubic | Kobra 3 | 180 | Medição de terceiros | [Filamino](https://filamino.com/blog/3d-printer-electricity-cost) |
| FlashForge | Adventurer 5M | 130 | Medição de terceiros | [3D Calculators](https://3dcalculators.com/blog/3d-printer-power-consumption-by-model) |
| FlashForge | AD5X | 115 | Medição de terceiros | [3D Calculators](https://3dcalculators.com/blog/3d-printer-power-consumption-by-model) |
| Prusa | MK4 / MK4S | 95 | Medição de terceiros | [Filamino](https://filamino.com/blog/3d-printer-electricity-cost) |
| Outra | potência digitada pelo usuário | campo obrigatório, maior que zero |  |  |

Pesquisa feita em 30/11/2026. Só a Bambu Lab publica médias medidas por modelo; as demais vêm de testes de terceiros ou de estimativa, como indicado na coluna Base. São médias com PLA: na própria tabela da Bambu Lab, a A1 passa de 95 W com PLA para 200 W com PETG. A sua planilha estima 350 W para a AD5X, contra 115 W medidos com PLA; a diferença pode vir da mesa a 110 °C considerada na planilha.

**Catálogo de tarifas de energia.** Arquivo estático `src/domain/energyTariffs.ts` com a tarifa residencial média de cada estado, a data de referência e a fonte. Ao escolher o estado, o campo de preço do kWh é preenchido e pode ser editado; um botão restaura o valor do catálogo. Abaixo do campo fica o helper text "Média do estado sem impostos (ANEEL, nov/2026). Confira o valor por kWh na sua conta".

| UF | Estado | Tarifa média (reais por kWh) |
| --- | --- | --- |
| AC | Acre | 0,8297 |
| AL | Alagoas | 0,8514 |
| AP | Amapá | 0,8252 |
| AM | Amazonas | 0,8757 |
| BA | Bahia | 0,7983 |
| CE | Ceará | 0,7018 |
| DF | Distrito Federal | 0,8343 |
| ES | Espírito Santo | 0,8343 |
| GO | Goiás | 0,8684 |
| MA | Maranhão | 0,8888 |
| MT | Mato Grosso | 0,8994 |
| MS | Mato Grosso do Sul | 0,9391 |
| MG | Minas Gerais | 0,8306 |
| PA | Pará | 1,0432 |
| PB | Paraíba | 0,7097 |
| PR | Paraná | 0,7710 |
| PE | Pernambuco | 0,7989 |
| PI | Piauí | 0,9467 |
| RJ | Rio de Janeiro | 1,2007 |
| RN | Rio Grande do Norte | 0,7758 |
| RS | Rio Grande do Sul | 0,8439 |
| RO | Rondônia | 0,7624 |
| RR | Roraima | 0,7895 |
| SC | Santa Catarina | 0,7560 |
| SP | São Paulo | 0,8617 |
| SE | Sergipe | 0,8293 |
| TO | Tocantins | 0,9928 |

Fonte: [Wattcerto, média por estado com dados da ANEEL](https://wattcerto.com.br/tarifas/), última alteração em 27/11/2026. Três limites desses números: são tarifas homologadas antes de ICMS e PIS/COFINS, então a conta real por kWh é mais alta; são médias entre as distribuidoras do estado (São Paulo tem 19, Santa Catarina tem 26); e mudam a cada reajuste anual e com a bandeira tarifária. Por isso o campo é editável e a data de referência aparece na tela.

**Catálogo de materiais extras.** Arquivo estático `src/domain/extras.ts` com nome, grupo e unidade de cada item, sem preço. Na tela Calcular, o campo "Materiais extras" é um multiselect agrupado; cada item escolhido vira uma linha com quantidade e custo unitário. Quantidade e custo unitário pertencem somente àquela peça: nenhum valor é reaproveitado entre peças, e toda peça nova começa sem materiais extras e com os campos de custo vazios. "Outro" é a última opção e pede nome e custo.

| Grupo | Item | Unidade |
| --- | --- | --- |
| Embalagem | Caixa de papelão | unidade |
| Embalagem | Envelope de segurança ou saco de envio | unidade |
| Embalagem | Saquinho plástico ou zip | unidade |
| Embalagem | Plástico bolha ou enchimento | aplicação |
| Embalagem | Fita adesiva | aplicação |
| Embalagem | Tag, adesivo da marca ou cartão de agradecimento | unidade |
| Ferragens e componentes | Ímã de neodímio | unidade |
| Ferragens e componentes | Inserto roscado de latão | unidade |
| Ferragens e componentes | Parafuso e porca | unidade |
| Ferragens e componentes | Argola ou corrente de chaveiro | unidade |
| Ferragens e componentes | Rolamento | unidade |
| Ferragens e componentes | LED, módulo de luz ou vela eletrônica | unidade |
| Ferragens e componentes | Pilha ou bateria | unidade |
| Ferragens e componentes | Mecanismo de relógio | unidade |
| Ferragens e componentes | Palito ou haste (topper) | unidade |
| Ferragens e componentes | Pé de borracha ou feltro | unidade |
| Adesivos | Cola instantânea (cianoacrilato) | aplicação |
| Adesivos | Cola epóxi | aplicação |
| Adesivos | Cola quente | aplicação |
| Adesivos | Fita dupla face | aplicação |
| Acabamento | Lixa | aplicação |
| Acabamento | Primer | aplicação |
| Acabamento | Tinta spray ou acrílica | aplicação |
| Acabamento | Verniz | aplicação |
| Acabamento | Massa ou resina de acabamento | aplicação |
| Outro | Nome digitado pelo usuário | unidade |

A lista parte dos itens que guias de precificação de impressão 3D tratam como custo direto por peça: [ferragens, adesivos, acabamento e embalagem](https://cursa.app/pt/pagina/custos-na-impressao-3d-para-pequenos-negocios-materiais-consumo-e-perdas) e [tudo o que vai na caixa](https://beancount.io/pt/blog/2026/09/26/pricing-3d-printed-product-bill-of-materials-cogs-guide). Para itens por aplicação, o custo unitário é a estimativa de quanto do tubo, da lata ou do rolo cada peça consome. Embalagem compartilhada por várias peças entra rateada.

### 4.2 Custo da peça

| Regra | Descrição |
| --- | --- |
| RN-01 | Filamento total (g) = peso líquido + trocas de cor × perda por troca |
| RN-02 | Custo de filamento = filamento total ÷ 1000 × preço por kg (o da peça, se informado; senão o padrão) |
| RN-03 | Custo de energia = horas de impressão × potência ÷ 1000 × preço do kWh |
| RN-04 | Custo de depreciação = horas de impressão × custo da impressora ÷ vida útil |
| RN-05 | Custo de mão de obra = minutos de pós-processamento ÷ 60 × valor da hora |
| RN-06 | Subtotal direto = soma de RN-02 a RN-05 |
| RN-07 | Custo de impressão = subtotal ÷ (1 − taxa de falha). O custo de falhas embutido é a diferença entre os dois |

```latex
C = \frac{C_{fil} + C_{ener} + C_{dep} + C_{mo}}{1 - f}
```

**RN-11, materiais extras.** Custo de extras = soma de quantidade × custo unitário de cada item escolhido na peça. Custo total = custo de impressão + custo de extras, e é esse total que entra como C nas fórmulas de preço da seção 4.3. Os extras ficam fora da divisão pela taxa de falha, porque são aplicados depois que a peça saiu boa da impressora. Peça sem extras tem custo de extras igual a zero. Os extras são dados da peça: o app não guarda custo unitário por item nem sugere valores de outras peças.

### 4.3 Preço mínimo e preço indicado

Para uma faixa com comissão c e taxa fixa F, imposto t e margem m (todas as porcentagens incidem sobre o preço de venda):

```latex
P(m) = \frac{C + F}{1 - c - t - m}
```

- **Preço mínimo** = P(10%): cobre custo, taxas e imposto e deixa 10% de lucro sobre o preço de venda. O percentual é fixo, na constante MIN\_MARGIN = 0.10 de src/domain, e não é editável no app.
- **Preço indicado** = P(m) com o lucro desejado informado no campo da calculadora, que precisa ser maior que 10%.
- **Lucro** em um preço qualquer P = P × (1 − c − t) − F − C. **Margem real** = lucro ÷ P.

**RN-08, escolha da faixa.** As taxas dependem do preço e o preço depende das taxas. Para cada canal, e separadamente para o preço mínimo e o indicado:

1. Para cada faixa, calcule P com a comissão e a taxa fixa dela.
2. Se P ficar abaixo do piso da faixa, suba P para o piso. Se ficar acima do teto, descarte a faixa.
3. Entre as faixas que sobraram, fique com a de menor preço.
4. Se o preço foi elevado ao piso, mostre a `Pill` "ajustado para R$ X" e a margem real, que fica acima da desejada.

**RN-09, margem impossível.** Se c + t + m ≥ 100% em uma faixa, ela é descartada. Se todas forem descartadas, o canal mostra "margem inviável neste canal" em vez de um preço.

**RN-10, simular preço.** O usuário pode digitar um preço de venda e ver lucro e margem real em cada canal, com a faixa correspondente àquele preço. Serve para avaliar desconto na feira ou preço arredondado. Margem real abaixo de 10% aparece com alerta; margem negativa, como prejuízo.

**RN-13, arredondamento comercial.** O preço mínimo e o preço indicado sobem para o próximo valor terminado em ,90; um valor que já termina em ,90 não muda (37,67 vira 37,90; 37,95 vira 38,90). O arredondamento acontece dentro do passo 2 da RN-08, depois do ajuste ao piso: se o valor arredondado passar do teto da faixa, a faixa é descartada. Lucro e margem real são calculados sobre o preço arredondado, e o valor exato aparece em legenda abaixo dele. A conta é feita em centavos inteiros para evitar erro de ponto flutuante. A simulação de preço (RN-10) não arredonda o que o usuário digita.

**RN-14, imposto.** (A RN-12, taxa de exposição da feira, foi retirada em 30/11/2026 e o número não é reutilizado.) O imposto sobre a venda começa em 0% e continua editável em Parâmetros. Enquanto estiver em 0%, a tela Calcular e o relatório impresso mostram o aviso "Imposto sobre a venda não considerado neste cálculo".

### 4.4 Canais e faixas padrão

Taxas dos marketplaces conferidas em 30/11/2026. Cada canal é uma lista de faixas de preço com comissão percentual e valor fixo por venda; tudo fica editável na tela Canais, com a data da última conferência visível.

**Mercado Livre.** Comissão padrão de 12% no anúncio Clássico e 17% no Premium, o meio das faixas oficiais (10% a 14% e 15% a 19%, conforme a categoria). Desde 02/03/2026 o antigo custo fixo de cerca de 6 reais abaixo de 79 deu lugar a um custo de envio cobrado em toda venda, por peso e faixa de preço. O app usa como valor fixo o custo de envio de pacotes de até 0,3 kg, igual nos dois tipos de anúncio:

| Faixa de preço (reais) | Valor fixo por venda (reais) |
| --- | --- |
| até 18,99 | 5,65 |
| 19,00 a 48,99 | 6,85 |
| 49,00 a 78,99 | 8,15 |
| 79,00 a 99,99 | 12,95 |
| 100,00 a 119,99 | 14,95 |
| 120,00 a 149,99 | 16,95 |
| 150,00 a 199,99 | 19,05 |
| a partir de 200,00 | 21,65 |

Esses valores valem para envio por Coleta, Agência ou Full, com reputação verde ou conta sem reputação. Pacotes de 0,3 a 0,5 kg pagam de 0,10 a 1,60 a mais por faixa. No Envios Flex e no envio próprio vale outro custo fixo abaixo de 79, de 6,25 a 6,75 segundo fontes secundárias. Abaixo de 19 o custo de envio é limitado à metade do preço; o app não aplica esse teto, o que deixa o preço um pouco conservador nessa faixa. Fonte: [Nação Digital, com as páginas oficiais conferidas em novembro de 2026](https://nacao.digital/blog/taxas-do-mercado-livre/).

**Demais canais.**

| Canal | Faixa de preço (reais) | Comissão | Valor fixo por venda (reais) | Em vigor desde |
| --- | --- | --- | --- | --- |
| Shopee | até 79,99 | 20% | 4,50 | 01/10/2026 |
| Shopee | 80,00 a 99,99 | 14% | 16,00 | março de 2026 |
| Shopee | 100,00 a 199,99 | 14% | 20,00 | março de 2026 |
| Shopee | a partir de 200,00 | 14% | 26,00 | março de 2026 |
| TikTok Shop | até 49,99 | 10% | 4,00 | 15/07/2026 |
| TikTok Shop | a partir de 50,00 | 6% | 6,00 | 15/07/2026 |
| Feira livre | qualquer | 0% | 0,00 |  |
| Venda direta | qualquer | 0% | 0,00 |  |

O que mudou em relação à planilha: na Shopee, o valor fixo da primeira faixa subiu de 4,00 para 4,50; no Mercado Livre, o valor fixo de 6,00 abaixo de 79 e zero acima virou a tabela de envio. O TikTok Shop segue igual. Fontes: [Shopee, tabela por CPF e CNPJ](https://hunterhub.com.br/blog/taxa-shopee-cpf-cnpj/) e [TikTok Shop, comissão e taxa por item](https://nacao.digital/blog/tiktok-shop/).

Três custos ficam fora do padrão e podem ser acrescentados editando o canal: na Shopee, vendedor CPF com mais de 450 pedidos em 90 dias paga 3,00 a mais por item; no TikTok Shop, o programa de frete grátis cobra mais 6% do preço, com teto de 50,00 por item; no Mercado Livre, publicidade e armazenagem do Full. A venda direta fica em zero por decisão sua: os 10% de lucro mínimo absorvem eventuais taxas de pagamento.

### 4.5 Validações

- Horas de impressão e peso líquido: maiores que zero.
- Trocas de cor: inteiro maior ou igual a zero. Minutos de pós-processamento: maior ou igual a zero.
- Taxa de falha, comissão e imposto: de 0% a menos de 100%. Lucro desejado: maior que 10% e menor que 100%; com valor inválido o campo mostra erro, o preço indicado fica vazio e o preço mínimo continua visível.
- Vida útil da impressora: maior que zero.
- Faixas de um canal: ordenadas, sem sobreposição e sem buraco; a última não tem teto.

### 4.6 Casos de teste de referência

Valores da planilha, com margem de 30% e imposto de 0%, sempre comparando o preço exato, antes do arredondamento da RN-13, com tolerância de 0,01. Os testes não dependem dos valores iniciais do app: usam como fixture os parâmetros da planilha (energia 0,80, potência 350 W, impressora 4.249,00, vida útil 5.000 h, filamento 120,00, purga 5 g, falha 12% e mão de obra 25,00) e os canais da planilha (Mercado Livre Clássico com 12% mais 6,00 até 78,99 e 12% sem valor fixo a partir de 79,00; Shopee com 20% mais 4,00 até 79,99 e 14% mais 16,00 de 80,00 a 99,99). O preço indicado da tabela é no Mercado Livre Clássico da fixture, e o preço mínimo exato do Topper de bolo nesse canal é 28,01.

| Peça | Horas | Peso (g) | Trocas | Pós (min) | Filamento total (g) | Custo total (R$) | Preço indicado (R$) | Lucro (R$) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Topper de bolo | 1,5 | 35,0 | 3 | 15 | 50,0 | 15,85 | 37,67 | 11,30 |
| Cubo infinito mini | 0,5 | 8,8 | 0 | 2 | 8,8 | 2,79 | 15,15 | 4,55 |
| Cubo infinito flat | 1,0 | 11,8 | 0 | 2 | 11,8 | 3,84 | 16,97 | 5,09 |
| Troféu tubarão | 5,0 | 92,0 | 6 | 5 | 122,0 | 25,42 | 54,18 | 16,25 |

Dois casos extras, calculados por mim a partir das fórmulas, cobrem a RN-08:

- **Faixa elevada ao piso.** Custo total de R$ 43,50 no Mercado Livre Clássico: a faixa até 78,99 daria R$ 85,34 (acima do teto, descartada); a faixa a partir de 79 daria R$ 75,00 (abaixo do piso). Preço indicado = R$ 79,00, margem real de 32,9%.
- **Duas faixas possíveis.** Troféu tubarão na Shopee: a primeira faixa dá R$ 58,85; a segunda daria R$ 73,97, elevada ao piso de R$ 80,00. Preço indicado = R$ 58,85.

Um caso extra cobre a RN-11: Topper de bolo com 2 ímãs a 1,00 cada no Mercado Livre Clássico. Custo total = 17,85; preço mínimo = 30,57; preço indicado = 41,11.

Casos das regras novas, todos com os parâmetros da planilha:

- **RN-13, função de arredondamento.** 37,67 vira 37,90; 28,01 vira 28,90; 15,14 vira 15,90; 16,97 vira 17,90; 54,18 vira 54,90; 79,00 vira 79,90; 37,90 continua 37,90; 37,95 vira 38,90.
- **Canais padrão de 30/11/2026.** Topper de bolo no Mercado Livre Clássico: preço indicado exato de 39,13, exibido como 39,90; preço mínimo exato de 29,10, exibido como 29,90.

## 5. Plano de desenvolvimento

São 20 tarefas em 6 fases, cada uma pequena o bastante para um pull request do Codex com critério de aceite verificável por comando. A ordem coloca as regras de negócio antes da interface, porque o Codex consegue provar sozinho que um cálculo está certo, mas não consegue ver se o vidro ficou bonito.

### 5.1 Como trabalhar com o Codex

- **Uma tarefa por pull request.** Passe o ID da tarefa e peça para ler `AGENTS.md` e as seções citadas deste documento, que deve ser exportado em Markdown para `docs/planejamento.md` no repositório.
- **Aceite por comando.** Toda tarefa termina com `npm run lint`, `npm run typecheck`, `npm test` e `npm run build` passando.
- **Revisão visual é sua.** As tarefas de interface são conferidas por você no preview da Vercel, pela rota `/styleguide` e no celular.
- **Sem improviso de visual.** O Codex só usa os tokens da seção 2; cor, raio ou sombra fora dos tokens é motivo de reprovação.

Conteúdo inicial do `AGENTS.md`:

```markdown
# Instruções para agentes

- Leia docs/planejamento.md antes de qualquer tarefa. Ele é a fonte da verdade.
- Stack fechada: Next.js (App Router, output export), TypeScript strict, Tailwind v4,
  Zustand, Zod, Vitest, @phosphor-icons/react. Não adicione dependências sem pedir.
- Formspark: envie por fetch para https://submit-form.com/ + NEXT_FORMSPARK_FORM_ID,
  sem SDK. Guia para agentes: https://documentation.formspark.io/skills/formspark/SKILL.md
- Todo cálculo fica em src/domain, em funções puras. Componentes não fazem conta.
- src/domain não importa React, store nem nada de fora da pasta.
- Use somente os tokens de src/styles/tokens.css. Nunca escreva cor, raio,
  sombra ou blur literal em componente.
- Não altere fórmulas nem valores padrão de src/domain sem um teste que
  comprove o novo comportamento contra a seção 4 do planejamento.
- Interface e mensagens em português do Brasil. Código e commits em inglês.
- Antes de concluir: npm run lint && npm run typecheck && npm test && npm run build.
- Faça apenas a tarefa pedida. Não refatore arquivos fora do escopo.
```

### 5.2 Fase 0, fundação

| ID | Tarefa | Critério de aceite |
| --- | --- | --- |
| T01 | Criar o projeto Next.js com TypeScript strict, Tailwind v4, ESLint, Vitest e os scripts `lint`, `typecheck`, `test`, `build`; adicionar `AGENTS.md` e `docs/planejamento.md` | Os quatro scripts passam; `next build` gera a pasta `out` |
| T02 | Conectar o repositório à Vercel e cadastrar NEXT\_FORMSPARK\_FORM\_ID com o ID do seu formulário (feito por você, não pelo Codex) | Push na branch principal publica; pull request gera preview |

### 5.3 Fase 1, domínio

| ID | Tarefa | Critério de aceite |
| --- | --- | --- |
| T03 | `types.ts` e `defaults.ts` com o modelo da seção 3.3 e os valores das seções 4.1 e 4.4, mais printers.ts, energyTariffs.ts e extras.ts com os catálogos da seção 4.1, e resolveParams | Teste confirma que toda lista de faixas padrão é ordenada, sem buraco e termina sem teto; todo item do catálogo de impressoras tem potência maior que zero, base e fonte; o catálogo de tarifas tem as 27 UFs sem repetição; resolveParams lista os campos vazios e usa a potência digitada quando a impressora é Outra |
| T04 | `cost.ts`: função `computeCost(piece, params)` que devolve cada parcela de RN-01 a RN-07 | As 4 peças da seção 4.6 batem em filamento total e custo total, com tolerância de 0,01; o caso com materiais extras da seção 4.6 passa |
| T05 | `pricing.ts`: `priceForChannel(cost, channel, margin, taxRate)` com RN-08, RN-09 e RN-13 (arredondamento), e `profitAt(price, cost, channel, taxRate)` para RN-10 | As 4 peças batem em preço indicado e lucro; os 2 casos extras, o preço mínimo de referência e os casos das regras novas da seção 4.6 passam; canal inviável devolve estado próprio, sem lançar erro |
| T06 | `format.ts`: moeda, percentual e leitura de número digitado com vírgula | `formatBRL(37.666)` devolve `R$ 37,67`; `parseDecimal('1,5')` devolve 1.5 |

### 5.4 Fase 2, design system

| ID | Tarefa | Critério de aceite |
| --- | --- | --- |
| T07 | `tokens.css`, `globals.css`, fontes Geist, classe `.glass` com os dois fallbacks e o fundo com as três manchas no `layout.tsx` | Nenhum valor literal de cor fora de `tokens.css` (verificado por busca no código) |
| T08 | Componentes base: Button, StatCell, Select, MultiSelect, `GlassCard`, `NumberField`, `Stepper`, `MarginField`, `SegmentedControl`, `Pill`, `Toast`, `EmptyState` | Cada um com teste de renderização e de interação por teclado; foco visível |
| T09 | `BottomSheet` e `TabBar` | Sheet fecha com Esc e prende o foco; TabBar marca a rota ativa |
| T10 | Rota `/styleguide` mostrando todos os tokens e componentes em todos os estados | Você aprova o visual no preview, no celular |

### 5.5 Fase 3, estado e telas

| ID | Tarefa | Critério de aceite |
| --- | --- | --- |
| T11 | `useAppStore` com `params`, `channels`, `pieces`, persistência em `preco3d:v1`, schema Zod e migração | Teste: estado sobrevive a recarregar; estado corrompido volta ao padrão com aviso |
| T12 | Tela Calcular: campos da peça, MultiSelect de materiais extras, aviso de imposto zerado, `PriceHero`, lista de `ChannelCard`, `CostBreakdownBar` | Com os parâmetros da planilha preenchidos, digitar o Topper de bolo mostra R$ 39,90 no Mercado Livre Clássico, com o valor exato de R$ 39,13 em legenda; com parâmetro obrigatório vazio, a tela mostra o aviso e o atalho para Parâmetros; resultado atualiza a cada tecla, sem botão de calcular; lucro desejado de 10% ou menos mostra o erro no campo e esvazia o preço indicado |
| T13 | Tela Parâmetros com os campos da seção 4.1, select de estado que preenche o preço do kWh editável, select de impressora com Outra por último, restaurar padrões, exportar e importar JSON | Escolher uma impressora mostra a potência do catálogo; escolher Outra revela o campo de potência, obrigatório; taxa de falha abre em 5%; importar um arquivo exportado reproduz o estado; arquivo inválido é recusado com mensagem |
| T14 | Tela Canais: editar comissão e taxa fixa, ativar e desativar, criar canal próprio | Edição que quebra as regras de faixa da seção 4.5 é bloqueada com mensagem |
| T15 | Tela Peças: salvar, abrir, duplicar e excluir com confirmação | Peça salva reabre na tela Calcular com os mesmos valores |
| T16 | Simular preço (RN-10) na tela Calcular | Preço digitado mostra lucro e margem real por canal; prejuízo aparece em `--negative` com sinal de − |

### 5.6 Fase 4, acabamento

| ID | Tarefa | Critério de aceite |
| --- | --- | --- |
| T17 | Layout de duas colunas a partir de 1024 px e barra lateral | Sem rolagem horizontal de 360 a 1440 px |
| T18 | Passada de acessibilidade e README | Navegação completa por teclado; rótulos em todos os campos; Lighthouse de acessibilidade a partir de 95 |

As fases 1 e 2 não dependem uma da outra e podem correr em paralelo, em tarefas separadas do Codex. A fase 3 exige as duas concluídas.

### 5.7 Fase 5, relatório e feedback

| ID | Tarefa | Critério de aceite |
| --- | --- | --- |
| T19 | Rota `/relatorio` com `PrintReport`, folha `@media print` e os botões de impressão das telas Peças, Parâmetros e Calcular (seção 2.7) | O PDF gerado pelo navegador sai em A4 sem navegação, sem fundo escuro e sem cartão cortado entre páginas; os valores batem com a tela Calcular; você aprova o layout no preview |
| T20 | `FeedbackForm` no fim de todas as páginas, botão "Enviar feedback" com rolagem até `#feedback` e envio ao Formspark | Teste com `fetch` simulado cobre sucesso, erro e validação da mensagem; campo `_gotcha` presente e oculto; um envio real no preview chega ao seu painel do Formspark |

A fase 5 depende da fase 3 e pode correr em paralelo com a fase 4.

## 6. Decisões e pendências

As nove decisões que estavam abertas foram fechadas por você em 30/11/2026. Restam quatro conferências, nenhuma delas bloqueia o início do desenvolvimento.

| Tema | Decisão |
| --- | --- |
| Feira livre | Sem taxa no cálculo: a taxa de exposição é um valor fixo por feira, qualquer que seja o número de produtos, e por isso fica fora do preço por peça |
| Venda direta | Comissão e valor fixo em zero; os 10% de lucro mínimo cobrem eventuais taxas |
| Imposto | Fica em 0%, com aviso de que não está sendo considerado (RN-14) |
| Paleta | Segue a da seção 2.2; a decisão final vem depois de ver o app rodando |
| Arredondamento comercial | Ativo: preços sobem para o próximo final ,90 (RN-13) |
| Mais de um aparelho | Sem banco e sem login; botão de imprimir ou salvar em PDF com layout próprio (seção 2.7) |
| Catálogo de impressoras | Mantido como está |
| Tarifa de energia | Sem impostos, com aviso no campo e valor editável |
| Materiais extras | Lista mantida, sem a etiqueta de envio |

- [ ] **Categoria no Mercado Livre.** Os 12% e 17% são o meio das faixas oficiais. Confira o percentual da sua categoria no simulador de custos da sua conta e ajuste na tela Canais.
- [ ] **Envio no Mercado Livre.** O valor fixo assume pacote de até 0,3 kg por Coleta, Agência ou Full, com reputação verde. Se você usa Flex, envio próprio ou pacotes maiores, os valores mudam.
- [ ] **Aprovação visual.** Paleta e layout do relatório são aprovados por você no preview (T10 e T19).
- [ ] **ID do Formspark.** Cadastrar `NEXT_FORMSPARK_FORM_ID` na Vercel (T02).
