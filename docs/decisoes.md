# Decisões

Registro curto de escolhas que a próxima pessoa pode querer desfazer, com o motivo e o que ficou de fora.

| # | Decisão | Motivo | Custo / o que fica de fora |
| --- | --- | --- | --- |
| 1 | **SQLite (`node:sqlite`)**, sem ORM | Um arquivo, backup consistente com `VACUUM INTO`, zero serviço extra na VPS de 1 vCPU. Nenhuma dependência nativa. | Módulo ainda marcado como experimental no Node 22/24 (emite aviso). Instância única; escalar para várias exige trocar o banco e o limite de taxa. |
| 2 | **PDF no navegador** (`@react-pdf/renderer`) | Prévia e arquivo saem do mesmo código; o servidor não renderiza PDF por requisição. | O PDF depende do navegador do usuário. O link do cliente baixa o PDF montado no navegador dele. |
| 3 | **Prévia = PDF rasterizado** (`pdfjs-dist`) | "Prévia fiel" de verdade, não um HTML parecido. | Prévia leva alguns segundos em proposta longa; o worker do pdf.js é copiado para `public/` (`scripts/copy-assets.mjs`). |
| 4 | **Sem IA** | O produto não precisa; o portfólio mostra projetos com e sem IA. | Rascunho de escopo por IA ficou para a v0.2, só se justificar o custo (OpenRouter, modelo barato). |
| 5 | **Assinatura eletrônica avançada**, não ICP-Brasil (v0.2.0; substitui o "aceite simples" da v0.1.0) | Lei 14.063/2020 e MP 2.200-2/2001, art. 10, § 2º: vale entre partes que aceitam o método, declarado em cláusula no PDF. Emissor assina ao enviar (senha); cliente com nome, CPF/CNPJ (dígito verificador) e código de 6 dígitos por e-mail, com consentimento. Cada assinatura guarda IP, user-agent, hora, SHA-256 do documento e selo Ed25519 (chave no banco). Verificação pública por código. | Hora vem do relógio do servidor (sem TSA). Não serve onde a lei ou o contrato exige certificado ICP-Brasil. Quem controla o banco controla a chave do selo: o selo prova integridade para terceiros que confiam no operador, não substitui um terceiro de confiança. Textos de cláusula pedem revisão jurídica. |
| 6 | **Dinheiro em centavos, quantidade em centésimos, percentual em pontos-base** | Sem `float`; total, parcelas e PDF coincidem sempre. | Conversão nas bordas (campos de entrada). |
| 7 | **Limite de taxa em memória** | Instância única. | Reinicia com o processo; inútil com várias instâncias. |
| 8 | **E-mail só em log** (`data/outbox.log`) | Recuperar senha funciona em teste e demo sem SMTP. | **Em produção ninguém recebe o e-mail de recuperação** até existir um driver SMTP. Resumo semanal por e-mail ficou fora da v0.1.0 pelo mesmo motivo. |
| 9 | **Fuso fixo `America/Sao_Paulo`** (`NEXT_PUBLIC_BRIO_TZ`) | Servidor e navegador mostram a mesma data, sem erro de hidratação. | Hipótese: público no Brasil. Quem usa em outro fuso precisa trocar a variável no build. |
| 10 | **`lineHeight` por texto, não na página** | Bug verificado: `lineHeight` no estilo da `Page` do react-pdf faz o rodapé e `<Text render>` (número de página) sumirem. Há teste cobrindo o rodapé e "2 / 2". | Altura de linha repetida nos estilos de texto. |
| 11 | **Hifenização desligada** no PDF | Palavra nunca é cortada no meio. | Linhas um pouco mais irregulares. |
| 12 | **Resultados só com amostra** | Percentual só aparece com 5 ou mais enviadas nos últimos 90 dias; antes, "ainda é cedo". | — |
| 13 | **Amarelo só no botão principal e no item ativo** | `#F2C230` sobre papel tem contraste 1,59:1; texto e foco usam `#6F5200`. | Identidade mais contida. |
| 14 | **Cookie `Secure` segue o endereço público** (`BRIO_BASE_URL`) | Em produção https é Secure; o teste local em http precisa de cookie sem `Secure`. | Em produção, defina `BRIO_BASE_URL` com https. |
| 15 | **Container de 192 MB** (alvo da VPS) | Alvo declarado: `--max-old-space-size=128` no `Dockerfile`. | **Não medido ainda**: o spike com limite de memória não foi feito. |
