"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useId, useState, type FormEvent, type ReactNode } from "react";
import { api } from "./api";
import { useToast } from "./Toaster";
import { parseMoneyToCents } from "@/lib/format";

const Errors = createContext<Record<string, string>>({});

export function Field({
  name, label, hint, as = "input", type = "text", children, span, dataType, ...rest
}: {
  name: string;
  label: string;
  hint?: string;
  as?: "input" | "textarea" | "select";
  type?: string;
  span?: boolean;
  dataType?: "number" | "cents" | "lines";
  children?: ReactNode;
} & Record<string, unknown>) {
  const errors = useContext(Errors);
  const id = useId();
  const err = errors[name];
  const common = { id, name, "aria-invalid": err ? true : undefined, "aria-describedby": err ? `${id}-e` : hint ? `${id}-h` : undefined, "data-type": dataType, ...rest };
  return (
    <div className={`field${span ? " span" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {as === "textarea" ? <textarea {...common} /> : as === "select" ? <select {...common}>{children}</select> : <input type={type} {...common} />}
      {hint && !err && <span className="hint" id={`${id}-h`}>{hint}</span>}
      {err && <p className="err" id={`${id}-e`}>{err}</p>}
    </div>
  );
}

function collect(form: HTMLFormElement): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const el of Array.from(form.elements) as (HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)[]) {
    if (!el.name || el.disabled) continue;
    const t = el.dataset.type;
    if (el instanceof HTMLInputElement && el.type === "checkbox") out[el.name] = el.checked;
    else if (el instanceof HTMLInputElement && el.type === "radio") {
      if (el.checked) out[el.name] = el.value;
    } else if (t === "number") out[el.name] = el.value === "" ? Number.NaN : Number(el.value);
    else if (t === "cents") out[el.name] = parseMoneyToCents(el.value);
    else if (t === "lines") out[el.name] = el.value.split("\n").map((l) => l.trim()).filter(Boolean);
    else out[el.name] = el.value;
  }
  return out;
}

export function ActionForm({
  action, method = "POST", submitLabel, pendingLabel = "Salvando…", successMessage, redirectTo, resetOnSuccess, children, className = "stack", extra, extraBody, wrap, stripPrefix, submitClass = "btn primary",
}: {
  action: string;
  method?: "POST" | "PUT" | "PATCH";
  submitLabel: string;
  pendingLabel?: string;
  successMessage?: string;
  redirectTo?: string;
  resetOnSuccess?: boolean;
  children: ReactNode;
  className?: string;
  extra?: ReactNode;
  /** Campos fixos somados ao corpo (props de servidor precisam ser serializáveis: nada de funções). */
  extraBody?: Record<string, unknown>;
  /** Coloca os campos do formulário dentro desta chave do corpo ({ [wrap]: campos }). */
  wrap?: string;
  /** Remove este prefixo dos nomes dos campos (ex.: "p_12" → "12"). Campo numérico vazio vira null. */
  stripPrefix?: string;
  submitClass?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    setBusy(true);
    setError(null);
    setFields({});
    let body = collect(form);
    if (stripPrefix) body = Object.fromEntries(Object.entries(body).map(([k, v]) => [k.startsWith(stripPrefix) ? k.slice(stripPrefix.length) : k, Number.isNaN(v) ? null : v]));
    if (wrap) body = { [wrap]: body };
    const r = await api(action, method, { ...body, ...extraBody });
    setBusy(false);
    if (!r.ok) {
      setError(r.data.message ?? "Não foi possível concluir. Tente de novo.");
      setFields(r.data.fields ?? {});
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    if (successMessage) toast({ message: successMessage });
    if (resetOnSuccess) form.reset();
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  return (
    <Errors.Provider value={fields}>
      <form noValidate onSubmit={submit} className={className}>
        {error && <p className="form-error" role="alert">{error}</p>}
        {children}
        <div className="row">
          <button type="submit" className={submitClass} disabled={busy} aria-busy={busy}>{busy ? pendingLabel : submitLabel}</button>
          {extra}
        </div>
      </form>
    </Errors.Provider>
  );
}
