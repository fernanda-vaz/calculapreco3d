# Calcula preço 3D

Calculadora de preço para peças impressas em 3D. Você informa os dados da peça (tempo de impressão, peso, trocas de cor, pós-processamento e materiais extras) e o app mostra, para todos os canais de venda ao mesmo tempo, o **preço mínimo** (10% de lucro) e o **preço indicado** (com o lucro que você deseja), já com a faixa de taxa correta de cada canal e o arredondamento para valores terminados em ,90.

É um site estático, sem login e sem backend: os dados ficam no `localStorage` do navegador. A única chamada externa é o envio do formulário de feedback ao Formspark.

A fonte da verdade do projeto é [`docs/planejamento.md`](docs/planejamento.md): design system, arquitetura, regras de negócio (seção 4) e plano de tarefas. As regras para quem contribui, pessoa ou agente, estão em [`AGENTS.md`](AGENTS.md).

## Telas

| Rota | Tela |
| --- | --- |
| `/` | Calcular: campos da peça, materiais extras, preço indicado, preços por canal, simulação de preço e composição do custo |
| `/pecas` | Peças salvas: abrir, duplicar, excluir e imprimir |
| `/canais` | Canais de venda e faixas de taxa, editáveis; criar canal próprio |
| `/parametros` | Parâmetros de impressão, backup em JSON e restauração dos padrões |
| `/relatorio` | Relatório para impressão ou PDF (abre o diálogo de impressão do navegador) |
| `/styleguide` | Tokens e componentes do design system |

## Stack

- Next.js (App Router) com `output: 'export'`
- TypeScript em modo `strict`
- Tailwind CSS v4, com os tokens de `src/styles/tokens.css`
- Zustand com `persist` (estado no `localStorage`) e Zod (validação do estado salvo, dos formulários e do JSON importado)
- Vitest e Testing Library
- Phosphor Icons (`@phosphor-icons/react`)

Nenhuma dependência entra sem aprovação (veja `AGENTS.md`).

## Como rodar

Requer Node.js `^20.19.0` ou `>=22.12.0`.

```bash
npm install
npm run dev
```

O servidor de desenvolvimento abre em <http://localhost:3000>.

Antes de concluir qualquer mudança, os quatro comandos precisam passar:

```bash
npm run lint       # ESLint, sem avisos
npm run typecheck  # tsc --noEmit
npm test           # Vitest
npm run build      # gera o site estático na pasta out/
```

O `build` grava uma página por rota em `out/` (`index.html`, `pecas.html`, `canais.html`…). Para abrir essa pasta localmente, use um servidor estático que resolva `/pecas` para `pecas.html`; abrir os arquivos direto do disco não funciona.

## Variável de ambiente

| Variável | Uso |
| --- | --- |
| `NEXT_PUBLIC_FORMSPARK_FORM_ID` | ID do formulário no Formspark. O feedback é enviado por `fetch` para `https://submit-form.com/<id>`, sem SDK |

Para desenvolver, crie um arquivo `.env.local` (ignorado pelo Git) com `NEXT_PUBLIC_FORMSPARK_FORM_ID=seu-id`. O valor é lido no build. Sem a variável o app funciona normalmente; só o formulário de feedback avisa que o envio não está disponível e não faz requisição.

## Estrutura de pastas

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

Todo cálculo fica em `src/domain`; componente não faz conta. A lógica de cada tela fica em um hook (`usePieceDraft`, `useParamsForm`, `useFeedbackForm`) e o componente só monta a interface. Fórmulas e valores padrão do domínio só mudam com um teste que comprove o novo comportamento contra a seção 4 do planejamento. Componentes usam somente os tokens de `src/styles/tokens.css`.

## Dados e backup

- O estado (parâmetros, canais e peças) fica na chave `preco3d:v1` do `localStorage`, só naquele navegador.
- Parâmetros são salvos automaticamente a cada valor válido digitado; não há botão de salvar.
- Na Calcular, "Nova peça" limpa só os dados da peça. Parâmetros, canais e peças salvas continuam como estão.
- Dado salvo que não passa na validação é descartado: o app volta aos valores padrão e avisa.
- Em **Parâmetros → Backup e padrões**, "Exportar JSON" baixa o arquivo `calculapreco3d-backup.json` com parâmetros, canais e peças. "Importar JSON" valida o arquivo e, depois de uma confirmação, substitui os dados do navegador; arquivo inválido é recusado com mensagem. É assim que se leva os dados de um aparelho para outro.
- O imposto usado em todos os cálculos é o de Parâmetros. Cada peça guarda o imposto do momento em que foi salva apenas como registro.

## Deploy

O site é estático (`out/`). O plano (seção 3.4 do planejamento) é o repositório no GitHub ligado à Vercel com o preset Next.js, sem configuração extra, e com `NEXT_PUBLIC_FORMSPARK_FORM_ID` cadastrada no projeto da Vercel. Este repositório não tem arquivo de configuração da Vercel.

## Acessibilidade

- Interface em `pt-BR`, um `h1` por página e título de aba próprio em cada rota.
- Navegação completa por teclado: link "Pular para o conteúdo", navegação antes do conteúdo na ordem de foco, foco visível com anel de 2 px e alvos de toque de 44 px.
- Todo campo tem rótulo; erros ficam ligados ao campo e são anunciados; depois de um envio recusado o foco vai para o primeiro campo inválido.
- Cor nunca é o único sinal: lucro e prejuízo levam sinal de + e −.
- Animações respeitam `prefers-reduced-motion`.
