import type { ReactNode } from "react";

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="state" aria-labelledby="empty-t">
      <h2 id="empty-t">{title}</h2>
      <p>{children}</p>
      {action}
    </section>
  );
}
