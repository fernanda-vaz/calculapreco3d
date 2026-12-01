# Instruções para agentes

- Leia docs/planejamento.md antes de qualquer tarefa. Ele é a fonte da verdade.
- Stack fechada: Next.js (App Router, output export), TypeScript strict, Tailwind v4,
  Zustand, Zod, Vitest, @phosphor-icons/react. Não adicione dependências sem pedir.
- Formspark: envie por fetch para https://submit-form.com/ + NEXT_PUBLIC_FORMSPARK_FORM_ID,
  sem SDK. Guia para agentes: https://documentation.formspark.io/skills/formspark/SKILL.md
- Todo cálculo fica em src/domain, em funções puras. Componentes não fazem conta.
- src/domain não importa React, store nem nada de fora da pasta.
- Dependência de mão única: app → features → components/hooks → store/forms → domain.
  Texto digitado vira número em src/forms; a lógica de cada tela fica em um hook da
  funcionalidade (src/features/<nome>); page.tsx só monta a tela. Use o alias @/ nos imports.
- Use somente os tokens de src/styles/tokens.css. Nunca escreva cor, raio,
  sombra ou blur literal em componente.
- Não altere fórmulas nem valores padrão de src/domain sem um teste que
  comprove o novo comportamento contra a seção 4 do planejamento.
- Interface e mensagens em português do Brasil. Código e commits em inglês.
- Antes de concluir: npm run lint && npm run typecheck && npm test && npm run build.
- Faça apenas a tarefa pedida. Não refatore arquivos fora do escopo.
