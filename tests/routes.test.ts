import { describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { POST as reset } from "@/app/api/auth/reset/route";
import { GET as me } from "@/app/api/me/route";
import { GET as listClientsRoute, POST as createClientRoute } from "@/app/api/clients/route";
import { GET as listProposalsRoute, POST as createProposalRoute } from "@/app/api/proposals/route";
import { GET as getProposal, PUT as putProposal } from "@/app/api/proposals/[id]/route";
import { POST as sendRoute } from "@/app/api/proposals/[id]/send/route";
import { GET as pdfRoute } from "@/app/api/proposals/[id]/pdf/route";
import { GET as diffRoute } from "@/app/api/proposals/[id]/diff/route";
import { GET as exportRoute } from "@/app/api/proposals/export/route";
import { GET as usersRoute } from "@/app/api/users/route";
import { GET as auditRoute } from "@/app/api/audit/route";
import { GET as metricsRoute } from "@/app/api/metrics/route";
import { POST as trackRoute } from "@/app/api/public/[token]/track/route";
import { POST as acceptRoute } from "@/app/api/public/[token]/accept/route";
import { GET as publicPdf } from "@/app/api/public/[token]/pdf/route";
import { POST as demoReset } from "@/app/api/demo/reset/route";
import { POST as aiRoute } from "@/app/api/ai/draft/route";
import { setAiProvider } from "@/lib/server/ai";
import { get } from "@/lib/server/db";
import { PASSWORD, makeUser, rows, useFreshDb } from "./db-helpers";

useFreshDb();

const H = "http://app.test";
const call = (method: string, path: string, opts: { cookie?: string; body?: unknown; origin?: string } = {}) =>
  new Request(`${H}${path}`, {
    method,
    headers: { host: "app.test", "content-type": "application/json", ...(opts.cookie ? { cookie: opts.cookie } : {}), ...(opts.origin !== undefined ? { origin: opts.origin } : { origin: H }) },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
const ctx = <P extends Record<string, string>>(p: P) => ({ params: Promise.resolve(p) });

async function signIn(email: string) {
  const res = await login(call("POST", "/api/auth/login", { body: { email, password: PASSWORD } }));
  expect(res.status).toBe(200);
  return (res.headers.get("set-cookie") ?? "").split(";")[0]!;
}

async function world() {
  const owner = await makeUser("owner", "Marina Prado");
  const seller = await makeUser("seller", "Rafael Teixeira");
  const other = await makeUser("seller", "Ana Souza");
  return { owner, seller, other, co: await signIn(owner.email), cs: await signIn(seller.email), cx: await signIn(other.email) };
}

describe("autenticação nas rotas", () => {
  it("sem sessão: 401 em tudo que é privado", async () => {
    await world();
    for (const r of [await me(call("GET", "/api/me")), await listClientsRoute(call("GET", "/api/clients")), await listProposalsRoute(call("GET", "/api/proposals")), await metricsRoute(call("GET", "/api/metrics"))])
      expect(r.status).toBe(401);
  });

  it("login define cookie HttpOnly; credencial errada dá 401 sem dica; logout invalida", async () => {
    const { seller } = await world();
    const ok = await login(call("POST", "/api/auth/login", { body: { email: seller.email, password: PASSWORD } }));
    expect(ok.headers.get("set-cookie")).toMatch(/HttpOnly/);
    expect(ok.headers.get("set-cookie")).toMatch(/SameSite=Lax/);
    const bad = await login(call("POST", "/api/auth/login", { body: { email: seller.email, password: "errada-errada" } }));
    const bad2 = await login(call("POST", "/api/auth/login", { body: { email: "x@exemplo.com.br", password: "errada-errada" } }));
    expect(bad.status).toBe(401);
    expect(await bad.json()).toEqual(await bad2.json());
    const cookie = ok.headers.get("set-cookie")!.split(";")[0]!;
    expect((await me(call("GET", "/api/me", { cookie }))).status).toBe(200);
    await logout(call("POST", "/api/auth/logout", { cookie }));
    expect((await me(call("GET", "/api/me", { cookie }))).status).toBe(401);
  });

  it("CSRF: POST com Origin de outro site é recusado, mesmo com cookie válido", async () => {
    const { cs } = await world();
    const r = await createClientRoute(call("POST", "/api/clients", { cookie: cs, origin: "https://evil.example", body: { name: "Intruso" } }));
    expect(r.status).toBe(403);
    expect(rows("SELECT * FROM clients")).toHaveLength(0);
  });

  it("recuperação: mesma resposta para e-mail existente e inexistente", async () => {
    const { seller } = await world();
    const a = await (await reset(call("POST", "/api/auth/reset", { body: { email: seller.email } }))).json();
    const b = await (await reset(call("POST", "/api/auth/reset", { body: { email: "nao.existe@exemplo.com.br" } }))).json();
    expect(a).toEqual(b);
  });

  it("papéis no backend: vendedor leva 403 em /api/users e /api/audit, dono passa", async () => {
    const { cs, co } = await world();
    expect((await usersRoute(call("GET", "/api/users", { cookie: cs }))).status).toBe(403);
    expect((await auditRoute(call("GET", "/api/audit", { cookie: cs }))).status).toBe(403);
    expect((await demoReset(call("POST", "/api/demo/reset", { cookie: cs }))).status).toBe(403);
    expect((await usersRoute(call("GET", "/api/users", { cookie: co }))).status).toBe(200);
    const audit = await (await auditRoute(call("GET", "/api/audit", { cookie: co }))).json();
    expect(audit.chain.ok).toBe(true);
  });
});

describe("jornada completa pela API", () => {
  it("cliente → proposta → edição → envio → abertura → aceite → PDF", async () => {
    const { cs, cx, co } = await world();
    const client = await (await createClientRoute(call("POST", "/api/clients", { cookie: cs, body: { name: "Ateliê Horizonte", email: "marina@exemplo.com.br" } }))).json();
    expect(client.id).toBeGreaterThan(0);

    const created = await (await createProposalRoute(call("POST", "/api/proposals", { cookie: cs, body: { clientId: client.id } }))).json();
    const id = String(created.id);
    const detail = await (await getProposal(call("GET", `/api/proposals/${id}`, { cookie: cs }), ctx({ id }))).json();
    const content = { ...detail.content, items: [{ ...detail.content.items[0], unitPrice: 800 }, { id: "opc00001", optional: true, description: "SEO", details: "", quantity: 1, unitPrice: 200 }] };
    const saved = await putProposal(call("PUT", `/api/proposals/${id}`, { cookie: cs, body: { content } }), ctx({ id }));
    expect(saved.status).toBe(200);

    // IDOR: outro vendedor recebe 404; o dono enxerga
    expect((await getProposal(call("GET", `/api/proposals/${id}`, { cookie: cx }), ctx({ id }))).status).toBe(404);
    expect((await pdfRoute(call("GET", `/api/proposals/${id}/pdf`, { cookie: cx }), ctx({ id }))).status).toBe(404);
    expect((await getProposal(call("GET", `/api/proposals/${id}`, { cookie: co }), ctx({ id }))).status).toBe(200);

    const sent = await (await sendRoute(call("POST", `/api/proposals/${id}/send`, { cookie: cs }), ctx({ id }))).json();
    expect(sent).toMatchObject({ emailed: true, status: "enviada" });
    const token = sent.link.split("/p/")[1] as string;

    // o vendedor logado abrindo o link não conta como cliente
    expect(await (await trackRoute(call("POST", `/api/public/${token}/track`, { cookie: cs, body: {} }), ctx({ token }))).json()).toEqual({ ignored: true });
    expect(rows("SELECT * FROM views")).toHaveLength(0);

    const open = await trackRoute(call("POST", `/api/public/${token}/track`, { body: {} }), ctx({ token }));
    const { viewId } = await open.json();
    await trackRoute(call("POST", `/api/public/${token}/track`, { body: { viewId, sections: { escopo: 4000 } } }), ctx({ token }));
    expect(get<{ ms: number }>("SELECT ms FROM view_sections WHERE section = 'escopo'")?.ms).toBe(4000);

    const acc = await acceptRoute(call("POST", `/api/public/${token}/accept`, { body: { name: "Marina Duarte", selectedIds: ["opc00001"], confirm: true } }), ctx({ token }));
    expect(await acc.json()).toMatchObject({ already: false, totalCents: 100000 });
    const again = await acceptRoute(call("POST", `/api/public/${token}/accept`, { body: { name: "Marina Duarte", selectedIds: ["opc00001"], confirm: true } }), ctx({ token }));
    expect(await again.json()).toMatchObject({ already: true });

    const after = await (await getProposal(call("GET", `/api/proposals/${id}`, { cookie: cs }), ctx({ id }))).json();
    expect(after.proposal.status).toBe("aceita");
    expect(after.verification.ok).toBe(true);

    const pdf = await publicPdf(call("GET", `/api/public/${token}/pdf`), ctx({ token }));
    expect(pdf.status).toBe(200);
    expect(pdf.headers.get("content-type")).toBe("application/pdf");
    expect((await publicPdf(call("GET", "/api/public/token-invalido-123/pdf"), ctx({ token: "token-invalido-123" }))).status).toBe(404);

    const diff = await diffRoute(call("GET", `/api/proposals/${id}/diff?from=1&to=1`, { cookie: cs }), ctx({ id }));
    expect((await diff.json()).identical).toBe(true);
    const m = await (await metricsRoute(call("GET", "/api/metrics", { cookie: cs }))).json();
    expect(m).toMatchObject({ conversion: 1, wonCents: 100000 });
  });

  it("erros de validação voltam com campos e mensagem acionável", async () => {
    const { cs } = await world();
    const r = await createClientRoute(call("POST", "/api/clients", { cookie: cs, body: { name: "", email: "isso-nao-e-email" } }));
    expect(r.status).toBe(400);
    const j = await r.json();
    expect(j.message).toMatch(/Informe/);
    expect(j.fields).toHaveProperty("email");
  });

  it("export CSV: escopo do vendedor, separador ; e proteção contra fórmula", async () => {
    const { cs, cx } = await world();
    const client = await (await createClientRoute(call("POST", "/api/clients", { cookie: cs, body: { name: "=HYPERLINK(\"http://x\")" } }))).json();
    await createProposalRoute(call("POST", "/api/proposals", { cookie: cs, body: { clientId: client.id } }));
    const buf = Buffer.from(await (await exportRoute(call("GET", "/api/proposals/export", { cookie: cs }))).arrayBuffer());
    expect([...buf.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]); // BOM UTF-8 para o Excel
    const csv = buf.toString("utf8");
    expect(csv).toContain("Número;Título;Cliente");
    expect(csv).toContain("\"'=HYPERLINK(");
    const empty = await (await exportRoute(call("GET", "/api/proposals/export", { cookie: cx }))).text();
    expect(empty.trim().split(/\r?\n/)).toHaveLength(1);
  });

  it("corpo grande demais é recusado", async () => {
    const { cs } = await world();
    const r = await createClientRoute(call("POST", "/api/clients", { cookie: cs, body: { name: "x".repeat(300_000) } }));
    expect(r.status).toBe(413);
  });
});

describe("IA opcional", () => {
  it("sem chave configurada: 503 com mensagem; com provider fake: devolve rascunho", async () => {
    const { cs } = await world();
    delete process.env.OPENROUTER_API_KEY;
    const off = await aiRoute(call("POST", "/api/ai/draft", { cookie: cs, body: { kind: "intro", brief: "Site de quatro páginas para um ateliê" } }));
    expect(off.status).toBe(503);
    setAiProvider({ complete: async () => ({ text: "Um site claro para o ateliê.", tokens: 120 }) });
    const on = await aiRoute(call("POST", "/api/ai/draft", { cookie: cs, body: { kind: "intro", brief: "Site de quatro páginas para um ateliê" } }));
    expect(await on.json()).toMatchObject({ text: "Um site claro para o ateliê." });
  });
});
