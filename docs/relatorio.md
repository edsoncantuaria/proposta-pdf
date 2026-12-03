# Relatório final: Proposta que fecha v0.2.0

Status: **DONE** localmente (app, testes, e2e, axe, Lighthouse, container medido, docs, tag local). **Não executado**: deploy, DNS e CI no GitHub (sem push, conforme combinado). O CI ainda não roda o e2e (backlog B8).

## O que foi feito

Evolução do gerador v0.1.0 para um app real: login com papéis dono e vendedor, clientes, catálogo com tabelas de preço, modelos, propostas com versões e diff, link público rastreado (abertura e tempo por seção, sem dado pessoal além de IP truncado e hash diário), opcionais que recalculam o total, aceite com trilha auditável (hash do documento, data, hash do IP), fluxo de status, follow-up automático por job interno com driver de e-mail em log, funil e conversão, PDF fiel (mesma `lib/pdf`), auditoria encadeada, busca, filtros, paginação, CSV, rascunho com IA opcional (falso nos testes, teto diário), SQLite, `/health`, temas claro e escuro, estados vazio, erro e carregamento. Decisões em `docs/decisoes.md`, arquitetura em `docs/arquitetura.md`, revisão em `docs/revisao.md`.

## Verificação (saída real)

```
npx eslint .              -> rc=0 (sem mensagens)
npx tsc --noEmit          -> rc=0
npx vitest run            -> Test Files 12 passed (12) | Tests 150 passed (150)
npx next build            -> Compiled successfully
npx playwright test       -> 85 passed (jornadas 6, axe 49, visual 30), duas execuções seguidas
sh scripts/check-readme.sh README.md / --lang pt-BR README.pt-BR.md -> OK nos dois
docker compose -f deploy/docker-compose.yml config -q -> ok
```

Axe (WCAG 2.0/2.1 A e AA e boas práticas), 22 telas nos dois temas, falha em grave ou crítico: zero violações. Também há testes de teclado (ordem de Tab, foco visível com contorno de pelo menos 2 px, atalhos), de `prefers-reduced-motion` e de persistência do tema.

Lighthouse mobile (emulação padrão, build de produção, `docs/lighthouse/resultado.json`):

| Página | Perf | A11y | Boas práticas | LCP | CLS | TBT | JS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| login | 100 | 100 | 100 | 909 ms | 0,001 | 58 ms | 198 KB |
| painel | 100 | 100 | 100 | 911 ms | 0,024 | 29 ms | 150 KB |
| propostas | 100 | 100 | 100 | 908 ms | 0,004 | 31 ms | 150 KB |
| proposta | 100 | 100 | 100 | 908 ms | 0,009 | 31 ms | 152 KB |
| editor | 100 | 98 | 100 | 906 ms | 0,006 | 35 ms | 189 KB |
| link público | 100 | 100 | 100 | 905 ms | 0,033 | 67 ms | 186 KB |

Container (`docker run` com `--memory 192m`, 0,25 CPU, 100 processos, somente leitura, `cap-drop ALL`): `/health` 200 com `version 0.2.0` e `db true`; seis PDFs seguidos devolveram 200; pico de memória (VmHWM) 179 MB, sem OOM; imagem de 401 MB em disco.

## Riscos e o que não foi provado

- Margem de memória curta (179 de 192 MB) em rajada de PDFs; um pico maior pode matar o container.
- Lighthouse usa throttling simulado em máquina local; a rede real da VPS e do Cloudflare não foi medida.
- O e2e e o Lighthouse rodaram em Chrome local; as capturas dependem de fontes e renderização dessa máquina, então os baselines podem exigir `npm run e2e:update` em outro ambiente.
- A tela de auditoria ficou fora da regressão visual (depende de quantos logins ocorreram antes); está coberta por axe e pela jornada 3.
- Aceite é prova simples, não assinatura ICP-Brasil. Agendador exige instância única. Limitador de taxa em memória.
- Deploy, DNS, CI no GitHub e conferência do PDF em Acrobat, Preview e celular seguem pendentes.
- Resend e OpenRouter reais não foram exercitados (sem chaves); só os drivers de log e falso.

## Notas (0 a 10)

| Critério | Nota | Justificativa |
| --- | --- | --- |
| Profundidade de produto | 9,2 | Ciclo completo (rascunho, versões, link rastreado, opcionais, aceite auditável, follow-up, funil) com papéis aplicados no servidor, demo realista e estados vazios; falta logo, assinatura qualificada e integrações |
| Corretude | 9,3 | 150 testes com SQLite real e relógio injetável, transições e aceite idempotente e protegido de corrida; bugs reais achados por e2e e Lighthouse foram corrigidos |
| Testes | 9,4 | 150 de unidade e integração mais 85 de navegador (jornadas, axe nos dois temas, visual em 1440 e 390), duas execuções estáveis; e2e fora do CI |
| Visual | 9,3 | Direção "proposta tipográfica de estúdio" mantida, tokens com contraste AA testado, tema escuro, mobile revisado |
| Acessibilidade e desempenho | 9,5 | axe sem graves em 22 telas x 2 temas, Lighthouse 98 a 100, LCP 0,9 s |
| Documentação | 9,4 | README pt-BR e EN validados, arquitetura com runbook, decisões, revisão com achados e riscos honestos |
| Convenções | 9,4 | Commits convencionais atômicos, SemVer, Keep a Changelog, tag local, sem push |
| **Final** | **9,36** | Média dos sete critérios; profundidade acima de 9,0 e final acima de 9,3 |
