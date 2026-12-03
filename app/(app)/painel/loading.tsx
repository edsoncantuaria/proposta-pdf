export default function Loading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr">Carregando…</span>
      <span className="skel lg" />
      <span className="skel" style={{ width: "60%" }} />
      <div style={{ height: "1.5rem" }} />
      {[0, 1, 2, 3, 4].map((i) => <span key={i} className="skel row" />)}
    </div>
  );
}
