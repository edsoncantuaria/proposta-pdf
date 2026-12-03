# Arquitetura

Visão da v0.2.0. O que está aqui foi conferido no código; o que é limite ou aposta está marcado.

## Visão geral

```
navegador ──► proxy.ts (/ → /painel ou /login)
   │
   ├─ páginas (app/(app)/**, RSC) ──► lib/server/session.ts ──► módulos de domínio
   ├─ rotas /api/** ── route()/publicRoute() (lib/server/http.ts: sessão, papel, CSRF por Origin, erros)
   └─ /p/[token] + /api/public/** (sem login; rastreio e aceite)

instrumentation.ts: migra o banco, semeia a demo (SEED_DEMO) e inicia o agendador (setInterval 60 s)

módulos de domínio (lib/server): auth, clients, catalog, proposals, public, followups, metrics, csv, ai,
documents (PDF), audit, mailer, settings, backup, seed  ──►  db.ts (node:sqlite, WAL)  ──►  $DATA_DIR/proposta.db
```

Fluxo da proposta: `rascunho → enviada → vista → aceita | recusada | expirada`. A tabela `TRANSITIONS` em `proposals.ts` é a única fonte das transições; `expireDue` é idempotente e roda no agendador e antes de abrir o link.

## Módulos

| Módulo | Responsabilidade |
| --- | --- |
| `core.ts` | `AppError`, relógio injetável, hash, scrypt, JSON canônico, truncar IP, HMAC, limitador de taxa em memória |
| `db.ts`, `migrations.ts` | conexão, `PRAGMA user_version`, transações; migração 1 cria todo o esquema |
| `auth.ts` | login, sessões (token guardado como sha256), papéis, recuperação de senha por e-mail |
| `proposals.ts` | versões, travamento, envio, duplicação, status, busca e filtros (paginação por `page.ts`) |
| `public.ts` | resolve o link, registra abertura e tempo por seção, aceite e recusa |
| `followups.ts`, `scheduler.ts` | regras de cobrança, uma vez por (proposta, versão, tipo) em `follow_up_log` |
| `metrics.ts` | funil, conversão, tempos, por vendedor, lista de atenção |
| `audit.ts` | log encadeado: cada linha guarda o hash da anterior; `verifyAuditChain` confere |
| `ai.ts` | interface de provedor; OpenRouter real, falso nos testes; tetos diários de chamadas e tokens |
| `documents.ts` | PDF da proposta reaproveitando `lib/pdf`; aceita só inclui os opcionais escolhidos e o carimbo |

## Modelo de dados

`users`, `sessions`, `password_resets`, `settings`, `clients`, `catalog_items`, `price_tables`, `price_table_items`, `templates`, `proposals`, `proposal_versions` (conteúdo JSON + hash), `views`, `view_sections`, `acceptances`, `audit_log`, `outbox`, `follow_up_log`, `ai_usage`, `job_state`.

Decisões de modelo: dinheiro em centavos inteiros; o conteúdo da proposta é o tipo `Proposal` de `lib/proposal.ts` (com `id` e `optional` por item), serializado por versão; `sent_version` é o que o link público serve.

## Segurança e privacidade

- Senha com scrypt; e-mail desconhecido gasta o mesmo tempo e devolve a mesma mensagem; só falhas contam no limite de login (5 por e-mail e IP, 20 por IP, em 15 min).
- Cookie `pp_session` HttpOnly, SameSite=Lax, Secure em produção; sessão de 7 dias.
- CSRF: rotas que mudam estado comparam `Origin` com o host. CSP e cabeçalhos em `next.config.ts`.
- Rastreio: IP truncado (/24 ou /48) e HMAC diário; DNT/GPC conta só a abertura; teto de 60 s por lote e 4 h por visualização; usuário logado abrindo o link não conta; purge em 365 dias.
- Aceite: `documentHash = sha256(canonical{conteúdo, opcionais escolhidos ordenados, total})`; `verifyAcceptance` recalcula. Idempotente e protegido de corrida por transação.
- CSV com `;`, BOM UTF-8 e prefixo contra fórmulas (`=`, `+`, `-`, `@`).

## Operação (runbook)

- Dados: um volume em `/data`. Backup consistente com o app no ar: `npm run backup -- copia.db` (`VACUUM INTO`). Restaurar: parar o app, copiar o arquivo para `$DATA_DIR/proposta.db`, subir.
- Saúde: `GET /health` devolve 503 se o banco falhar e traz `lastJobAt`; se esse horário envelhecer mais que alguns minutos, o agendador parou.
- Agendador: roda dentro do processo (um só). Com mais de uma réplica, os envios duplicariam; por isso o deploy é de uma instância.
- E-mail: `MAIL_DRIVER=log` grava em `outbox` (tela E-mails). Com `resend`, falha de envio fica registrada no próprio `outbox`.
- Memória medida em container com limite de 192 MB: pico de 179 MB após gerar seis PDFs seguidos, sem OOM. A margem é curta; PDFs em rajada são o pior caso.

## Limites e roteiro honesto

- SQLite de arquivo único: um escritor por vez. Para um time pequeno basta; acima disso, migrar para Postgres exige trocar `db.ts` e as consultas com `strftime`.
- Limitador de taxa em memória: reinicia com o processo e não é compartilhado entre instâncias.
- O aceite é prova simples, não assinatura qualificada.
- Sem upload de logo, sem webhooks, sem e-mail de entrada. Ver o roteiro no README.
