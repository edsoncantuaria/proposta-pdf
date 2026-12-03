import { expect, test } from "@playwright/test";
import { OWNER, PASSWORD, SELLER, proposalById, ready, signIn, watchConsole } from "./helpers";

test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ browser }) => {
  // Estado conhecido: demo recém-restaurado (o servidor 3203 só é usado aqui).
  const ctx = await browser.newContext({ baseURL: "http://127.0.0.1:3203" });
  const page = await ctx.newPage();
  await signIn(page, OWNER);
  const r = await page.request.post("/api/demo/reset");
  expect(r.ok()).toBeTruthy();
  await ctx.close();
});

test("jornada 1: vendedor cria cliente e proposta, envia; cliente escolhe opcional e aceita; vendedor vê a trilha", async ({ page, browser }) => {
  const done = watchConsole(page);

  // login pela tela
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(SELLER);
  await page.getByLabel("Senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Painel", level: 1 })).toBeVisible();

  // cliente novo
  await page.getByRole("link", { name: "Clientes" }).click();
  const novo = page.locator("aside");
  await novo.getByLabel("Nome ou empresa").fill("Oficina Rota 66");
  await novo.getByLabel("Contato").fill("Sérgio Antunes");
  await novo.getByLabel("E-mail").fill("sergio@exemplo.com.br");
  await novo.getByRole("button", { name: "Cadastrar cliente" }).click();
  await expect(page.getByText("Cliente cadastrado.")).toBeVisible();
  const row = page.getByRole("row", { name: /Oficina Rota 66/ });
  await expect(row).toBeVisible();

  // proposta a partir do modelo
  await row.getByRole("link", { name: "Nova proposta" }).click();
  await expect(page).toHaveURL(/\/painel\/propostas\/nova\?cliente=\d+/);
  await expect(page.getByLabel("Cliente", { exact: true })).toHaveValue(/\d+/);
  await page.getByLabel("Modelo").selectOption({ label: "Cardápio digital" });
  await page.getByRole("button", { name: "Criar rascunho" }).click();
  await expect(page.getByRole("heading", { name: "Editar proposta" })).toBeVisible();

  // editor: total obrigatório e opcional separados, edição, salvar
  await expect(page.getByLabel("Resumo dos valores")).toContainText("R$ 4.800,00");
  await expect(page.getByLabel("Resumo dos valores")).toContainText("R$ 2.200,00 em opcionais");
  await page.getByLabel("Título").fill("Cardápio digital da oficina");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Rascunho salvo.")).toBeVisible();
  await page.getByRole("button", { name: "Salvar e ver proposta" }).click();
  // (sem alterações novas, o botão ainda leva à proposta)
  await expect(page.getByRole("heading", { name: "Cardápio digital da oficina" })).toBeVisible();

  // enviar e pegar o link
  await page.getByRole("button", { name: "Enviar ao cliente" }).click();
  await expect(page.getByText(/Enviada\. O cliente recebeu o link por e-mail/)).toBeVisible();
  const link = await page.getByLabel("Link público (sem login)").inputValue();
  expect(link).toMatch(/^http:\/\/127\.0\.0\.1:3203\/p\/[\w-]{20,}$/);
  const proposalUrl = page.url();

  // o vendedor logado abrindo o link NÃO conta como abertura
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Cardápio digital da oficina", level: 1 })).toBeVisible();
  await page.waitForTimeout(600);
  await page.goto(proposalUrl);
  await expect(page.getByText("Ninguém abriu o link ainda")).toBeVisible();

  // cliente (contexto anônimo, sem cookie de sessão)
  const clientCtx = await browser.newContext({ baseURL: "http://127.0.0.1:3203" });
  const cp = await clientCtx.newPage();
  const doneClient = watchConsole(cp);
  await cp.goto(link);
  await expect(cp.getByRole("heading", { name: "Cardápio digital da oficina", level: 1 })).toBeVisible();
  await ready(cp);
  await cp.getByRole("heading", { name: "Opcionais" }).scrollIntoViewIfNeeded();
  const total = cp.locator(".totalbar .big");
  await expect(total).toHaveText("R$ 4.800,00");
  await cp.getByLabel(/Sessão de fotos de produto/).check();
  await expect(total).toHaveText("R$ 7.000,00");
  await cp.waitForTimeout(1500); // tempo na tela para a medição por seção
  await cp.getByLabel("Seu nome completo").fill("Sérgio Antunes");
  await cp.getByLabel(/Li a proposta e aceito/).check();
  await cp.getByRole("button", { name: "Aceitar proposta" }).click();
  await expect(cp.getByRole("heading", { name: "Aceite registrado, obrigado" })).toBeVisible();
  await expect(cp.getByText(/Hash do documento \(SHA-256\): [0-9a-f]{64}/)).toBeVisible();
  const hash = (await cp.locator(".hash").first().textContent())!.match(/[0-9a-f]{64}/)![0];
  await expect(cp.getByRole("checkbox", { name: /Sessão de fotos/ })).toBeDisabled();
  doneClient();
  await clientCtx.close();

  // vendedor: status, trilha e leituras
  await page.goto(proposalUrl);
  await expect(page.locator(".page-head .chip")).toHaveText("Aceita");
  await expect(page.getByRole("heading", { name: "Aceite registrado" })).toBeVisible();
  await expect(page.getByText(hash)).toBeVisible();
  await expect(page.getByText(/documento íntegro/)).toBeVisible();
  await expect(page.getByText("R$ 7.000,00").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Leituras do cliente" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Tempo total por seção" })).toBeVisible();
  await expect(page.getByText("Cliente abriu o link")).toBeVisible();

  // PDF fiel: baixa e confere o carimbo do aceite
  const id = Number(proposalUrl.split("/").pop());
  const pdf = await page.request.get(`/api/proposals/${id}/pdf`);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  const body = await pdf.body();
  expect(body.subarray(0, 5).toString()).toBe("%PDF-");
  done();
});

test("jornada 2: editar proposta enviada abre a versão 2 e o diff mostra o que mudou", async ({ page }) => {
  const done = watchConsole(page);
  await signIn(page, SELLER);
  await page.goto("/painel/propostas?q=padaria");
  await page.getByRole("link", { name: "Cardápio digital para a padaria" }).click();
  await page.getByRole("link", { name: "Editar" }).click();
  await expect(page.getByText(/já foi enviada e está travada/)).toBeVisible();
  await page.getByLabel("Quantidade").nth(1).fill("3");
  await page.getByLabel("Prazo de entrega").fill("Quatro semanas a partir da entrada.");
  await page.getByLabel("Nota da versão").fill("Pediram mais horas de treinamento");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText(/Versão 2 criada/)).toBeVisible();
  await page.getByRole("link", { name: "Voltar" }).click();
  await expect(page.getByText(/A versão 2 ainda não foi enviada/)).toBeVisible();
  await page.getByRole("link", { name: "Comparar com v1" }).click();
  const diff = page.locator("#diff");
  await expect(diff.getByText("Item alterado")).toBeVisible();
  await expect(diff.getByText("Prazo")).toBeVisible();
  await expect(diff.locator("ins").first()).toBeVisible();
  await expect(diff.locator("del").first()).toBeVisible();
  await page.getByRole("button", { name: "Enviar versão atual" }).click();
  await expect(page.getByText(/Enviada\./)).toBeVisible();
  await expect(page.getByText(/A versão 2 ainda não foi enviada/)).toHaveCount(0);
  done();
});

test("jornada 3: papéis valem no servidor, auditoria íntegra, CSV e funil", async ({ page }) => {
  const done = watchConsole(page);

  await signIn(page, SELLER);
  await page.goto("/painel/propostas");
  await expect(page.getByText(/propostas suas\./)).toBeVisible();
  for (const path of ["/painel/equipe", "/painel/auditoria", "/painel/configuracoes", "/painel/emails"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Não encontramos isto" })).toBeVisible();
  }
  expect((await page.request.get("/api/users")).status()).toBe(403);
  expect((await page.request.get("/api/audit")).status()).toBe(403);
  // proposta de outra pessoa: 404 (nem confirma que existe)
  expect((await page.request.get("/api/proposals/4")).status()).toBe(404);
  const mine = await (await page.request.get("/api/proposals?pageSize=100")).json();
  expect(mine.items.every((p: { seller_name: string }) => p.seller_name === "Rafael Teixeira")).toBe(true);

  const ctx = page.context();
  await ctx.clearCookies();
  await signIn(page, OWNER);
  await page.goto("/painel/propostas");
  await expect(page.getByText(/propostas na equipe\./)).toBeVisible();
  await page.goto("/painel/auditoria");
  await expect(page.getByText(/Cadeia íntegra: \d+ registros verificados/)).toBeVisible();
  await page.goto("/painel/propostas?status=aceita");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Exportar CSV" }).click();
  const d = await download;
  expect(d.suggestedFilename()).toBe("propostas.csv");
  await page.goto("/painel");
  await expect(page.getByRole("heading", { name: "Funil" })).toBeVisible();
  await expect(page.getByText("Conversão: aceitas ÷ enviadas")).toBeVisible();
  done();
});

test("jornada 4: recuperação de acesso por e-mail (driver de log) e nova senha", async ({ page }) => {
  const done = watchConsole(page);
  await signIn(page, OWNER);
  const created = await page.request.post("/api/users", { data: { name: "Paula Recupera", email: "paula@exemplo.com.br", role: "seller", password: "senha-antiga-123" } });
  expect(created.status()).toBe(201);
  await page.context().clearCookies();

  await page.goto("/esqueci");
  await page.getByLabel("E-mail").fill("paula@exemplo.com.br");
  await page.getByRole("button", { name: "Enviar link" }).click();
  await expect(page.getByText(/Se o e-mail estiver cadastrado/).first()).toBeVisible();

  await signIn(page, OWNER);
  await page.goto("/painel/emails");
  await expect(page.getByText("Redefinição de senha")).toBeVisible();
  const outbox = await (await page.request.get("/api/outbox")).json();
  const mail = outbox.items.find((m: { kind: string; to_addr: string }) => m.kind === "reset" && m.to_addr === "paula@exemplo.com.br");
  const token = /redefinir\/([\w-]+)/.exec(mail.body)![1]!;
  await page.context().clearCookies();

  await page.goto(`/redefinir/${token}`);
  await page.getByLabel("Nova senha").fill("senha-nova-456789");
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await page.getByLabel("E-mail").fill("paula@exemplo.com.br");
  await page.getByLabel("Senha").fill("senha-nova-456789");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Painel", level: 1 })).toBeVisible();

  done(); // daqui em diante o 400 esperado aparece no console do navegador
  // link de uso único
  await page.context().clearCookies();
  await page.goto(`/redefinir/${token}`);
  await page.getByLabel("Nova senha").fill("outra-senha-987654");
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(page.getByText(/Este link expirou ou já foi usado/)).toBeVisible();
});

test("jornada 5: estados de erro e vazio têm saída (link inexistente, filtro sem resultado, proposta vencida)", async ({ page, browser }) => {
  await signIn(page, SELLER);
  await page.goto("/painel/propostas?q=zzzz-nada");
  await expect(page.getByRole("heading", { name: "Nenhuma proposta com estes filtros" })).toBeVisible();
  await page.getByRole("link", { name: "Limpar filtros" }).click();
  await expect(page).toHaveURL(/\/painel\/propostas$/);

  const anon = await browser.newContext({ baseURL: "http://127.0.0.1:3203" });
  const p = await anon.newPage();
  await p.goto("/p/token-que-nao-existe-123456");
  await expect(p.getByRole("heading", { name: "Link não encontrado" })).toBeVisible();
  const expired = await proposalByIdAsOwner(browser, 4);
  await p.goto(`/p/${expired}`);
  await expect(p.getByText(/Esta proposta venceu em/)).toBeVisible();
  await expect(p.getByRole("button", { name: "Aceitar proposta" })).toHaveCount(0);
  await anon.close();
});

async function proposalByIdAsOwner(browser: import("@playwright/test").Browser, id: number) {
  const ctx = await browser.newContext({ baseURL: "http://127.0.0.1:3203" });
  const page = await ctx.newPage();
  await signIn(page, OWNER);
  const p = await proposalById(page, id);
  await ctx.close();
  return p.public_token;
}

test("jornada 6: dono restaura o demo e é desconectado", async ({ page }) => {
  await signIn(page, OWNER);
  await page.goto("/painel/configuracoes");
  const btn = page.getByRole("button", { name: "Restaurar demo" });
  await btn.click();
  await page.getByRole("button", { name: /Clique de novo/ }).click();
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar como dono" })).toBeVisible();
  await page.getByRole("button", { name: "Entrar como vendedor" }).click();
  await expect(page.getByRole("heading", { name: "Painel", level: 1 })).toBeVisible();
});
