import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pager } from "@/components/ui/Pager";
import { dateTime } from "@/lib/format";
import { listOutbox } from "@/lib/server/mailer";
import { requireOwnerPage } from "@/lib/server/session";

export const metadata: Metadata = { title: "E-mails" };

export default async function OutboxPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  await requireOwnerPage();
  const sp = await searchParams;
  const res = listOutbox({ page: sp.pagina });
  const driver = process.env.MAIL_DRIVER === "resend" && process.env.RESEND_API_KEY ? "resend" : "log";
  return (
    <>
      <div className="page-head"><div><h1>E-mails</h1><p>Tudo que o app enviou: link de proposta, avisos ao vendedor, comprovantes e lembretes automáticos.</p></div></div>
      <p className="hint-box">{driver === "log" ? "Driver atual: log. Nada sai para a internet; as mensagens ficam registradas aqui para conferir o texto. Para enviar de verdade, configure MAIL_DRIVER=resend (ver README)." : "Driver atual: resend. As mensagens saem pela API configurada e ficam registradas aqui."}</p>
      {res.items.length === 0 ? <EmptyState title="Nenhum e-mail ainda">Envie uma proposta ou peça a recuperação de senha para ver as mensagens aparecerem.</EmptyState> : (
        <>
          <div className="stack">
            {res.items.map((m) => (
              <details key={m.id} className="panel">
                <summary style={{ cursor: "pointer" }}><strong>{m.subject}</strong> <span className="sub" style={{ display: "inline" }}>· para {m.to_addr} · {dateTime(m.at)} · {m.kind} · {m.status}</span></summary>
                <pre style={{ whiteSpace: "pre-wrap", font: "inherit", margin: ".75rem 0 0" }}>{m.body}</pre>
              </details>
            ))}
          </div>
          <Pager page={res.page} pages={res.pages} total={res.total} href={(n) => `/painel/emails?pagina=${n}`} />
        </>
      )}
    </>
  );
}
