import { ChevronDown } from "lucide-react";

/** Seção recolhível (details nativo: teclado e leitor de tela funcionam sem JavaScript). */
export function Acc({ id, title, hint, open = false, children }: { id: string; title: string; hint?: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="acc" open={open} id={id}>
      <summary><h2>{title}</h2>{hint && <span className="acc-hint">{hint}</span>}<ChevronDown className="chev" aria-hidden="true" /></summary>
      <div className="acc-body">{children}</div>
    </details>
  );
}
