import Link from "next/link";
import { getSession } from "@/lib/http";
import { getLocale } from "@/lib/locale";
import { landing } from "@/lib/landing";
import { statusLabel, tr } from "@/lib/i18n";
import { Mark } from "@/components/Logo";
import { Flag } from "@/components/Flag";

/** Páginas do PDF real (public/landing/doc-*.webp, geradas por scripts/capture.mjs) em 560 e 1120 px de largura. */
const PW = 560, PH = 792;
function Page({ dir, f, alt, sizes, priority }: { dir: string; f: string; alt: string; sizes: string; priority?: boolean }) {
  return (
    <picture>
      <source type="image/webp" srcSet={`${dir}/doc-${f}-560.webp 560w, ${dir}/doc-${f}-1120.webp 1120w`} sizes={sizes} />
      <img src={`${dir}/doc-${f}-1120.webp`} alt={alt} width={PW * 2} height={PH * 2} {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} decoding="async" />
    </picture>
  );
}

/** Recorte de uma imagem maior: (x, y, w, h) em pixels da imagem de origem, que mede W x H. */
function Crop({ src, W, H, x, y, w, h, alt, priority }: { src: string; W: number; H: number; x: number; y: number; w: number; h: number; alt: string; priority?: boolean }) {
  return (
    <div className="crop" style={{ aspectRatio: `${w} / ${h}` }}>
      <img src={src} alt={alt} width={W} height={H} style={{ width: `${(W / w) * 100}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` }} {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} decoding="async" />
    </div>
  );
}

export default async function Landing() {
  const locale = await getLocale();
  const c = landing[locale];
  const t = tr(locale);
  const logged = !!(await getSession());
  const dir = locale === "en" ? "/landing/en" : "/landing";
  const go = logged ? "/hoje" : "/criar-conta";
  const goLabel = logged ? c.open : c.cta;
  return (
    <div className="lp">
      <div className="lp-in">
        <header className="lnav">
          <Link href="/" className="brand" style={{ margin: 0 }}><Mark />{t.appName.toLowerCase()}</Link>
          <nav aria-label="Seções"><a href="#como">{t.landingNavHow}</a><a href="#documento">{c.navDoc}</a><a href="#para">{t.landingNavFor}</a><a href="#perguntas">{t.landingNavFaq}</a></nav>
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
      </div>

      <main id="main">
        <div className="lp-in">
          <section className="hero" aria-labelledby="hero-h">
            <div>
              <p className="lp-kicker">{c.kicker}</p>
              <h1 id="hero-h"><span>{c.title1}</span><span className="mark">{c.title2}</span></h1>
              <p className="lead">{c.lead}</p>
              <div className="hero-cta">
                <Link className="btn btn-primary pill" href={go}>{goLabel}</Link>
                <a className="btn pill" href="#como">{c.ctaSecondary}</a>
              </div>
              <p className="hint" style={{ marginTop: 14 }}>{c.note}</p>
            </div>
            <div className="hero-stage">
              <div className="pg hero-cover">
                <Page dir={dir} f="cover" alt={c.notes[0].alt} sizes="(max-width: 900px) 60vw, 330px" priority />
              </div>
              <p className="cap">{c.heroCover}</p>
              <div className="hero-sheet">
                <Crop src={`${dir}/doc-${c.notes[2].f}-1120.webp`} W={PW * 2} H={PH * 2} x={c.notes[2].x * 2} y={c.notes[2].y * 2} w={c.notes[2].w * 2} h={c.notes[2].hh * 2} alt={c.notes[2].alt} priority />
              </div>
              <p className="cap hero-sheet-cap">{c.heroScope}</p>
              <p className="hero-credit">{c.heroCaption}</p>
            </div>
          </section>
        </div>

        <section id="como" className="ink" aria-labelledby="como-h">
          <div className="lp-in">
            <h2 id="como-h">{c.how}</h2>
            <p className="lead">{c.howLead}</p>
            <ol className="rail">
              {c.flow.map((f) => <li key={f.s}><b>{statusLabel(locale, f.s)}</b><span>{f.p}</span></li>)}
            </ol>

            <div className="steps3">
              <div className="stp stp-1">
                <div className="media frame">
                  <Crop src={`${dir}/editor-2056.webp`} W={2056} H={1400} x={60} y={0} w={1000} h={800} alt={c.steps[0].alt} />
                </div>
                <div className="txt"><span className="n" aria-hidden="true">01</span><h3>{c.steps[0].h}</h3><p>{c.steps[0].p}</p></div>
              </div>
              <div className="stp stp-2">
                <div className="txt"><span className="n" aria-hidden="true">02</span><h3>{c.steps[1].h}</h3><p>{c.steps[1].p}</p></div>
                <div className="media phone">
                  <img src={`${dir}/link-780.webp`} srcSet={`${dir}/link-390.webp 390w, ${dir}/link-780.webp 780w`} sizes="(max-width: 900px) 300px, 300px" alt={c.steps[1].alt} width={780} height={1560} loading="lazy" decoding="async" />
                </div>
              </div>
              <div className="stp stp-3">
                <div className="txt"><span className="n" aria-hidden="true">03</span><h3>{c.steps[2].h}</h3><p>{c.steps[2].p}</p></div>
                <div className="media">
                  <div className="frame"><Crop src={`${dir}/hoje-2000.webp`} W={2000} H={1280} x={540} y={150} w={1440} h={1000} alt={c.steps[2].alt} /></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="documento" className="doc" aria-labelledby="doc-h">
          <div className="lp-in">
            <h2 id="doc-h">{c.docTitle}</h2>
            <p className="lead">{c.docLead}</p>
            <div className="anat">
              {[2, 0, 1, 3].map((i) => {
                const n = c.notes[i];
                const sizes = i === 0 ? "(max-width: 900px) 90vw, 330px" : "(max-width: 900px) 92vw, 640px";
                return (
                  <figure key={n.h} className={`an an-${i === 2 ? 3 : i === 0 ? 1 : i === 1 ? 2 : 4}`}>
                    <div className="sheet">
                      <span className="badge" aria-hidden="true">{i + 1}</span>
                      {i === 0 ? <Page dir={dir} f="cover" alt={n.alt} sizes={sizes} /> : <Crop src={`${dir}/doc-${n.f}-1120.webp`} W={PW * 2} H={PH * 2} x={n.x * 2} y={n.y * 2} w={n.w * 2} h={n.hh * 2} alt={n.alt} />}
                    </div>
                    <figcaption><h3>{n.h}</h3><p>{n.p}</p></figcaption>
                  </figure>
                );
              })}
            </div>
            <p className="hint" style={{ marginTop: 32 }}>{c.imgNote}</p>
          </div>
        </section>

        <section id="para" className="who" aria-labelledby="para-h">
          <div className="lp-in who-grid">
            <div><h2 id="para-h">{c.forTitle}</h2>{c.forP.map((p) => <p key={p}>{p}</p>)}</div>
            <div className="nots"><h3>{c.notTitle}</h3><ul>{c.notItems.map((i) => <li key={i}>{i}</li>)}</ul></div>
          </div>
        </section>

        <section id="perguntas" className="band" aria-labelledby="faq-h">
          <div className="lp-in">
            <h2 id="faq-h" style={{ fontSize: 30 }}>{c.faqTitle}</h2>
            <div className="faq">{c.faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
          </div>
        </section>

        <section className="final">
          <div className="lp-in">
            <div className="copy">
              <h2><span className="mark">{c.finalTitle}</span></h2>
              <p>{c.finalP}</p>
              <Link className="btn btn-primary pill" href={go}>{goLabel}</Link>
            </div>
            <div className="final-page" aria-hidden="true">
              <Page dir={dir} f="2" alt="" sizes="(max-width: 900px) 70vw, 420px" />
            </div>
          </div>
        </section>
      </main>

      <div className="lp-in">
        <footer className="foot"><span className="row" style={{ gap: 8 }}><Mark size={22} />brio</span><a href="https://edsondev.com.br">{c.made}</a></footer>
      </div>
    </div>
  );
}
