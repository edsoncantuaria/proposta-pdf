# Deploy (VPS de demos)

1. `docker network create vitrines-edge` (uma vez; o cloudflared deve estar nela).
2. Copie o repositório para `/opt/vitrines/proposta-pdf/` e rode `docker compose -f deploy/docker-compose.yml up -d --build`.
3. Acrescente `cloudflared.ingress.example.yml` ao ingress e rode `cloudflared tunnel route dns <tunel> proposta-pdf.edsondev.com.br`.
4. Confira `GET /health` (200 com versão). Limites: 192 MB, 0,25 CPU, 100 processos, sistema de arquivos somente leitura.
5. Sem banco e sem segredos: a proposta não é guardada no servidor.
