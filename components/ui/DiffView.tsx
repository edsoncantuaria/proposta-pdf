import { money } from "@/lib/format";
import type { VersionDiff } from "@/lib/diff";
import type { Currency } from "@/lib/proposal";

export function DiffView({ diff, from, to, currency }: { diff: VersionDiff; from: number; to: number; currency: Currency }) {
  if (diff.identical) return <p className="muted">As versões {from} e {to} têm o mesmo conteúdo.</p>;
  const delta = diff.total.delta;
  return (
    <div className="diff stack">
      <p style={{ margin: 0 }}>
        Total obrigatório: <strong>{money(diff.total.before, currency)}</strong> → <strong>{money(diff.total.after, currency)}</strong>{" "}
        <span style={{ color: delta === 0 ? "var(--muted)" : delta < 0 ? "var(--danger)" : "var(--ok)", fontWeight: 600 }}>
          ({delta > 0 ? "+" : ""}{money(delta, currency)})
        </span>
      </p>
      {diff.fields.map((f) => (
        <div key={f.field} className="diff-item">
          <p className="eyebrow">{f.label}</p>
          <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>
            {f.parts.map((p, i) => (p.type === "add" ? <ins key={i}>{p.text}</ins> : p.type === "del" ? <del key={i}>{p.text}</del> : <span key={i}>{p.text}</span>))}
          </p>
        </div>
      ))}
      {diff.items.map((i) => (
        <div key={i.id} className="diff-item">
          <p style={{ margin: 0 }}>
            <span className={`tag ${i.kind}`}>{i.kind === "added" ? "Item novo" : i.kind === "removed" ? "Item removido" : "Item alterado"}</span>
            <strong>{i.name}</strong>
          </p>
          {i.changes.map((c) => (
            <p key={c.field} className="sub" style={{ margin: ".15rem 0 0" }}>{c.label}: <del>{c.before || "vazio"}</del> <ins>{c.after || "vazio"}</ins></p>
          ))}
        </div>
      ))}
      {(diff.terms.added.length > 0 || diff.terms.removed.length > 0) && (
        <div className="diff-item">
          <p className="eyebrow">Condições</p>
          {diff.terms.removed.map((t) => <p key={t} style={{ margin: 0 }}><del>{t}</del></p>)}
          {diff.terms.added.map((t) => <p key={t} style={{ margin: 0 }}><ins>{t}</ins></p>)}
        </div>
      )}
    </div>
  );
}
