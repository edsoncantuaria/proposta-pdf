# Issues locais

Registro das tarefas do projeto, do início ao fim (issue #41 do perfil). Rascunhos prontos para `gh issue create` no final; nada foi criado no GitHub por este registro.

## Épico: gerador de proposta comercial em PDF

| # | Tarefa | Estado | Por quê |
| --- | --- | --- | --- |
| L1 | Scaffold Next.js 16 (App Router, TS, ESLint) e CI | feito | Fase 1 da issue |
| L2 | Modelo da proposta, validação zod, totais em centavos | feito | Fase 1; evita erro de ponto flutuante |
| L3 | Formulário PT/EN com erros acessíveis | feito | Fase 1 e 3 |
| L4 | Lib de PDF reaproveitável (`lib/pdf/`), comparação de libs | feito | #56 e #57 vão reutilizar |
| L5 | PDF com capa, grelha de 12, fontes embutidas, quebra de página | feito | Fase 2 |
| L6 | Preview A4 fiel (geometria compartilhada) | feito | Fase 2; risco "PDF diferente do preview" |
| L7 | Lista local das últimas propostas (localStorage) | feito | Escopo; sem banco, cabe na VPS |
| L8 | Direção visual "proposta tipográfica de estúdio" | feito | Direção da #41 (refeito após a revisão da issue) |
| L9 | Testes que geram o PDF e afirmam conteúdo e páginas | feito | Critério de testes |
| L10 | README (pt-BR + EN), prints e GIF reais | feito | Padrão #30 |
| L11 | `deploy/` standalone com limites da VPS, `/health`, rodapé com link | feito | Padrão de publicação |
| L12 | Revisão do diff, relatório, tag `v0.1.0` local | feito | Padrões de orquestração |
| L13 | Deploy em `proposta-pdf.edsondev.com.br` | **pendente (orquestrador)** | Exige VPS e tunnel |
| L14 | Conferir o PDF em mais leitores (Acrobat, Preview, celular) | **pendente (precisa do Edson)** | Risco da issue; só poppler e Chrome foram usados |

## Épico v0.2.0: Proposta que fecha

| # | Tarefa | Estado | Por quê |
| --- | --- | --- | --- |
| P1 | SQLite, migrações, backup | feito | base de dados real |
| P2 | Login, papéis dono e vendedor, recuperação de senha | feito | app multiusuário |
| P3 | Clientes, catálogo, tabelas de preço, modelos | feito | reuso entre propostas |
| P4 | Versões, diff, máquina de status, busca e filtros | feito | proposta viva |
| P5 | Link público rastreado, opcionais, aceite auditável | feito | diferencial de produto |
| P6 | Follow-up automático, funil, conversão, CSV, auditoria | feito | fechar e medir |
| P7 | Rascunho com IA (OpenRouter, teto, falso nos testes) | feito | opcional |
| P8 | Interface, temas claro e escuro, estados vazio, erro, carregamento | feito | produto real |
| P9 | Playwright (jornadas, axe, visual 1440 e 390), Lighthouse | feito | evidência medida |
| P10 | Container com volume e limites, README, arquitetura | feito | publicação |
| P11 | Deploy da v0.2.0 | **pendente (orquestrador)** | exige VPS |

Backlog novo: B5 logo e marca por cliente; B6 assinatura ICP-Brasil; B7 webhooks; B8 CI com e2e (hoje o e2e roda local); B9 limitador de taxa compartilhado.

## Backlog (v0.2+)

| # | Tarefa | Prioridade |
| --- | --- | --- |
| B1 | Upload de logo opcional (PNG/SVG, tamanho limitado) | média |
| B2 | Rate limit em `/api/pdf` por IP | feito na v0.2.0 (20 por minuto) |
| B3 | Hifenização em português no PDF e no preview | baixa |
| B4 | Segunda página de capa com índice para propostas longas | baixa |

## Rascunhos para `gh issue create` (não executados)

```sh
gh issue create -R edsoncantuaria/proposta-pdf -t "Upload de logo opcional" \
  -b "Aceitar PNG/SVG pequeno, embutir no PDF e no preview, sem guardar no servidor."

gh issue create -R edsoncantuaria/proposta-pdf -t "Rate limit em /api/pdf" \
  -b "Limitar por IP; a rota é pública e gera PDF (CPU)."

gh issue create -R edsoncantuaria/proposta-pdf -t "Conferir PDF em Acrobat, Preview e celular" \
  -b "Comparar visualmente com o preview; registrar divergências em docs/revisao.md."
