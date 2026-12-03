<a id="readme-top"></a>

<div align="center">

<img src="./design/logo/logo.svg" alt="Logo do Brio" width="160">

<p align="center">
  <b>Propostas comerciais: escreve, envia por link ou PDF A4, acompanha, fecha.</b><br />
  Para quem cobra por projeto e quer saber quando abriram a proposta, o que vence e o que fechou.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="Licença: MIT"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Português</b>
</p>

</div>

> [!IMPORTANT]
> Versão 0.1.0, instância única, uso próprio e demonstração. O aceite é um registro simples (nome, hora, hash do documento), não assinatura com certificado. E-mails de recuperação de senha vão para um arquivo de log até existir um driver SMTP.

<div align="center">
  <img src="./docs/screenshots/editor.jpg" alt="Editor do Brio: formulário de itens à esquerda e a prévia do PDF A4 à direita" width="760">
</div>

## O que é

O Brio é um sistema de propostas, não um formulário que imprime PDF. Você escreve a proposta a partir de um modelo, escolhe o cliente, puxa itens do catálogo, e total, desconto, imposto e parcelas se calculam sozinhos. A prévia ao lado do formulário é o PDF de verdade (português ou inglês, duas paletas).

Você envia um link. O cliente lê, comenta, aceita ou recusa sem criar conta. A versão enviada trava; editar abre a versão 2 e o link antigo avisa. A tela Hoje mostra quanto espera resposta e o que pede atenção, cada item com uma mensagem sugerida para copiar.

Stack: Next.js 16 (App Router, TypeScript), SQLite via `node:sqlite`, `@react-pdf/renderer` no navegador, sem IA.

## O que não é

- Não é assinatura digital: sem ICP-Brasil, sem certificado.
- Não é contrato, fatura, cobrança nem Pix.
- Não dispara e-mail em massa: o produto não envia nada sozinho.
- Não é multiusuário: um dono por espaço (o esquema já traz `workspace_id`).
- Não escala horizontalmente: limite de taxa e job de vencimento ficam em memória.

## Começar em 30s

Node 22.13 ou mais novo.

```sh
git clone https://github.com/edsoncantuaria/proposta-pdf
cd proposta-pdf
npm ci
npm run dev        # http://localhost:3000
```

Crie a conta na landing, escolha o modelo "Projeto de site", selecione um cliente e clique em "Enviar proposta". Para uma demo populada, em outro terminal: `npm run seed` (conta `demo@brio.test`, senha em `scripts/seed.mjs`).

## Instalação

Produção roda o servidor standalone.

```sh
npm ci
npm run build
BRIO_SECRET="uma-frase-longa-e-aleatoria" BRIO_BASE_URL="https://seu.dominio" npm start
```

Ou com Docker: `docker build -t brio .` e `docker run -p 3000:3000 -v brio-data:/data -e BRIO_SECRET=... -e BRIO_BASE_URL=... brio`. As variáveis estão em `.env.example`. `BRIO_SECRET` é obrigatório em produção; use `https` em `BRIO_BASE_URL` para o cookie de sessão sair `Secure`.

## Como testar

```sh
npm run check      # glossário, tokens, lint, tipos, testes unitários e de integração
npm run build
npx playwright test  # 8 jornadas, axe, regressão visual em 1440 e 390 (precisa do Google Chrome)
```

Os mesmos comandos rodam em `.github/workflows/ci.yml`. As imagens de referência da regressão visual (`tests/e2e/__screenshots__`) foram geradas em uma máquina Linux; outro sistema pode renderizar as fontes de outro jeito e exigir `--update-snapshots`.

## Decisões

Os trade-offs (SQLite, PDF no navegador, aceite simples, limites em memória) estão em [docs/decisoes.md](docs/decisoes.md), a estrutura em [docs/arquitetura.md](docs/arquitetura.md), o escopo em [docs/produto.md](docs/produto.md) e os resultados em [docs/relatorio.md](docs/relatorio.md).

| Caminho | Responsável por |
| --- | --- |
| `src/app/` | páginas, rotas de API, manifest |
| `src/lib/service/` | regras de negócio (propostas, contas, biblioteca, dados) |
| `src/lib/pdf/` | o documento PDF, usado na prévia, no download e nos testes |
| `design/` | tokens e logo, fonte do CSS gerado |
| `tests/` | testes unitários, de integração e ponta a ponta |
| `docs/screenshots/` | capturas reais usadas neste README |

## i18n

Interface e PDF em português (padrão) e inglês. O idioma vem da conta, depois do cookie `brio_lang`, depois do navegador. A landing tem um seletor.

## Perguntas frequentes

**O cliente precisa criar conta?** Não. O link tem token de 128 bits, validade e pode ser revogado.

**O aceite vale como assinatura?** Registra nome, hora e o SHA-256 do documento. É aceite simples; use uma ferramenta de assinatura onde exigirem certificado.

**Consigo tirar meus dados?** Sim: exportação em JSON, CSV, backup do banco e exclusão da conta na tela Conta e dados.

## Problemas comuns

- **Ninguém recebe o e-mail de recuperação.** Esperado: as mensagens vão para `data/outbox.log` (`BRIO_OUTBOX`).
- **As datas saem com horas de diferença.** O fuso de exibição é `America/Sao_Paulo`; defina `NEXT_PUBLIC_BRIO_TZ` no build para mudar.
- **`ExperimentalWarning: SQLite`.** O `node:sqlite` ainda é experimental no Node 22 e 24.

## Roteiro

- [x] Contas, clientes, catálogo, modelos, versões, histórico, status
- [x] Prévia A4 ao vivo, PDF em PT e EN, duas paletas
- [x] Link do cliente: ver, comentar, aceitar, recusar, vencer
- [x] Exportar, importar, backup, apagar conta, PWA
- [ ] Driver SMTP e resumo semanal por e-mail
- [ ] Itens opcionais que o cliente liga e desliga, com o total recalculando
- [ ] Equipe e papéis
- [ ] Medição de memória em container de 192 MB

## Contribuir

Issues e correções pequenas são bem-vindas. Para mudança grande, abra uma issue antes.

## Licença

MIT. Veja [LICENSE](LICENSE). A fonte Hanken Grotesk usa a SIL OFL (`public/fonts/OFL-HankenGrotesk.txt`).

## Privacidade

Tudo fica no seu arquivo SQLite. O produto não faz requisições externas. O IP do cliente é guardado só como HMAC; a impressão digital do documento e o nome aceito ficam gravados com o aceite.

---

<div align="center">

Feito por <a href="https://github.com/edsoncantuaria">@edsoncantuaria</a> · <a href="https://edsondev.com.br">edsondev.com.br</a>

</div>
