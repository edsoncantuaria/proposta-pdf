"use client";

import { useId } from "react";
import { useToast } from "./Toaster";

export function CopyLink({ url, label = "Link público" }: { url: string; label?: string }) {
  const id = useId();
  const toast = useToast();
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast({ message: "Link copiado." });
    } catch {
      document.getElementById(id)?.focus();
      (document.getElementById(id) as HTMLInputElement | null)?.select();
      toast({ kind: "err", message: "Não consegui copiar sozinho: o link está selecionado, use Ctrl+C." });
    }
  }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="linkbox">
        <input id={id} readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="btn" onClick={copy}>Copiar</button>
      </div>
    </div>
  );
}
