import Link from "next/link";
import { getSession } from "@/lib/http";
import { getLocale } from "@/lib/locale";
import { landing } from "@/lib/landing";
import { tr } from "@/lib/i18n";
import { Mark } from "@/components/Logo";
import { Flag } from "@/components/Flag";

/** Variantes em WebP geradas a partir de public/landing/<nome>.jpg (ver scripts/capture.mjs). */
const WIDTHS: Record<string, [number, number]> = { editor: [640, 1028], hoje: [640, 1000], propostas: [640, 1000], link: [390, 780] };
function Shot({ img, alt, w, h, priority, sizes }: { img: string; alt: string; w: number; h: number; priority?: boolean; sizes: string }) {
  const base = img.replace(/\.jpg$/, "");
  const name = base.split("/").pop()!;
  const [a, b] = WIDTHS[name];
  return (
    <picture>
      <source type="image/webp" srcSet={`${base}-${a}.webp ${a}w, ${base}-${b}.webp ${b}w`} sizes={sizes} />
      <img src={img} alt={alt} width={w} height={h} {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} decoding="async" />
    </picture>
  );
}

export default async function Landing() {
  const locale = await getLocale();
  const c = landing[locale];
  const t = tr(locale);
  const logged = !!(await getSession());
  return (
    <>
      <div className="land">
        <header className="lnav">
          <Link href="/" className="brand" style={{ margin: 0 }}><Mark />{t.appName.toLowerCase()}</Link>
          <nav aria-label="Seções"><a href="#como">{t.landingNavHow}</a><a href="#para">{t.landingNavFor}</a><a href="#perguntas">{t.landingNavFaq}</a></nav>
          <span className="row" style={{ gap: 6 }}>
            <span className="row" role="group" aria-label={t.interfaceLanguage} style={{ gap: 4 }}>
              <a
                href="/api/lang?to=pt-BR"
                className="btn btn-sm btn-ghost"
                hrefLang="pt-BR"
                lang="pt-BR"
                aria-label="Português (Brasil)"
                title="Português (Brasil)"
                aria-current={locale === "pt-BR" ? "true" : undefined}
                style={{ padding: "0 8px", border: locale === "pt-BR" ? "1px solid var(--border)" : "1px solid transparent", background: locale === "pt-BR" ? "var(--card)" : "transparent" }}
              >
                <Flag locale="pt-BR" />
              </a>
              <a
                href="/api/lang?to=en"
                className="btn btn-sm btn-ghost"
                hrefLang="en"
                lang="en"
                aria-label="English (US)"
                title="English (US)"
                aria-current={locale === "en" ? "true" : undefined}
                style={{ padding: "0 8px", border: locale === "en" ? "1px solid var(--border)" : "1px solid transparent", background: locale === "en" ? "var(--card)" : "transparent" }}
              >
                <Flag locale="en" />
              </a>
            </span>
            {logged ? <Link className="btn btn-primary btn-sm" style={{ borderRadius: "var(--r-pill)" }} href="/hoje">{c.open}</Link> : <><Link className="btn btn-ghost btn-sm" href="/entrar">{t.signIn}</Link><Link className="btn btn-primary btn-sm" style={{ borderRadius: "var(--r-pill)" }} href="/criar-conta">{c.cta}</Link></>}
          </span>
        </header>

        <main id="main">
          <section className="hero">
            <div>
              <h1>{c.title}</h1>
              <p className="lead">{c.lead}</p>
              <div className="row" style={{ marginTop: 28 }}>
                <Link className="btn btn-primary" style={{ minHeight: 52, padding: "0 26px", borderRadius: "var(--r-pill)" }} href={logged ? "/hoje" : "/criar-conta"}>{logged ? c.open : c.cta}</Link>
                <a className="btn" style={{ minHeight: 52, padding: "0 22px", borderRadius: "var(--r-pill)" }} href="#como">{c.ctaSecondary}</a>
              </div>
              <p className="hint" style={{ marginTop: 14 }}>{c.note}</p>
              <ol className="track" aria-label={c.track.label}>
                {c.track.steps.map((step, i) => <li key={step} style={{ "--i": i } as React.CSSProperties}>{step}</li>)}
              </ol>
            </div>
            <div className="hero-stage">
              <div className="shot hero-desktop">
                <Shot img={c.steps[0].img} alt={c.steps[0].alt} w={c.steps[0].w} h={c.steps[0].h2} priority sizes="(max-width: 860px) 100vw, 560px" />
              </div>
              <div className="shot hero-phone" aria-hidden="true">
                <Shot img={c.steps[1].img} alt="" w={c.steps[1].w} h={c.steps[1].h2} sizes="180px" />
              </div>
            </div>
          </section>

          <section id="como" className="band" aria-labelledby="como-h">
            <h2 id="como-h" style={{ fontSize: 34, marginBottom: 12 }}>{c.how}</h2>
            {c.steps.map((s, i) => (
              <div className="step" key={s.h}>
                <div className="txt">
                  <span className="step-num num">0{i + 1}</span>
                  <h3>{s.h}</h3>
                  <p className="muted" style={{ fontSize: 17 }}>{s.p}</p>
                </div>
                <div className="shot" style={i === 1 ? { maxWidth: 320, justifySelf: "center" } : undefined}>
                  <Shot img={s.img} alt={s.alt} w={s.w} h={s.h2} sizes={i === 1 ? "320px" : "(max-width: 860px) 100vw, 560px"} />
                </div>
              </div>
            ))}
            <p className="hint">{c.imgNote}</p>
          </section>

          <section id="para" className="band" aria-labelledby="para-h">
            <div className="grid2" style={{ gap: 40, alignItems: "start" }}>
              <div className="card card-xl stack"><h2 id="para-h" style={{ fontSize: 28 }}>{c.forTitle}</h2>{c.forP.map((p) => <p key={p} className="muted" style={{ fontSize: 16, margin: 0 }}>{p}</p>)}</div>
              <div className="card card-xl stack"><h2 style={{ fontSize: 28 }}>{c.notTitle}</h2><ul className="stack muted" style={{ margin: 0, paddingLeft: 20, fontSize: 16 }}>{c.notItems.map((i) => <li key={i}>{i}</li>)}</ul></div>
            </div>
          </section>

          <section id="perguntas" className="band" aria-labelledby="faq-h">
            <h2 id="faq-h" style={{ fontSize: 30, marginBottom: 18 }}>{c.faqTitle}</h2>
            <div className="faq">{c.faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
          </section>

          <section className="band">
            <div className="final-cta">
              <h2 style={{ fontSize: 36, margin: 0 }}>{c.finalTitle}</h2>
              <p style={{ margin: "12px auto 26px", fontSize: 18, opacity: 0.82, maxWidth: "46ch" }}>{c.finalP}</p>
              <Link className="btn btn-primary" style={{ minHeight: 52, padding: "0 28px", borderRadius: "var(--r-pill)" }} href={logged ? "/hoje" : "/criar-conta"}>{logged ? c.open : c.cta}</Link>
            </div>
          </section>
        </main>

        <footer className="foot"><span className="row" style={{ gap: 8 }}><Mark size={22} />brio</span><a href="https://edsondev.com.br">{c.made}</a></footer>
      </div>
    </>
  );
}
