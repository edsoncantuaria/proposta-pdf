# Deploy (VPS de demos)

1. `docker network create vitrines-edge` (uma vez; o cloudflared deve estar nela).
2. Copie o repositório para `/opt/vitrines/proposta-pdf/`. Para IA ou e-mail real, crie `deploy/.env` (chmod 600) com `OPENROUTER_API_KEY`, `RESEND_API_KEY`, `MAIL_FROM` (e `MAIL_DRIVER=resend`). Depois: `docker compose -f deploy/docker-compose.yml up -d --build`.
3. Acrescente `cloudflared.ingress.example.yml` ao ingress e rode `cloudflared tunnel route dns <tunel> proposta-pdf.edsondev.com.br`.
4. Confira `GET /health` (200 com versão, banco e último job). Limites: 192 MB, 0,25 CPU, 100 processos, sistema de arquivos somente leitura; o SQLite fica no volume `proposta-data` (`/data`).
5. Backup: com o app parado, `docker run --rm -v proposta-pdf_proposta-data:/data -v "$PWD":/out alpine cp /data/proposta.db /out/proposta.db`. Restaurar: pare o app, copie o arquivo de volta para `/data/proposta.db` e suba de novo. Em desenvolvimento, `npm run backup -- copia.db` faz a cópia consistente com o app rodando (detalhes em `docs/arquitetura.md`).
