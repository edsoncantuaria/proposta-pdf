<a id="readme-top"></a>

<div align="center">

<img src="./design/logo/logo.svg" alt="Logo de Brio" width="160">

<p align="center">
  <b>Propuestas comerciales: escribir, enviar como enlace o PDF A4, seguir y cerrar.</b><br />
  Para quien cobra por proyecto y quiere saber cuándo se abrió una propuesta, qué vence y qué se cerró.
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.pt-BR.md">Português</a> · <b>Español</b>
</p>

</div>

> [!IMPORTANT]
> Versión 0.3.1, instancia única (un propietario por espacio de trabajo), lista para usar en producción en tu propio servidor. Las propuestas usan firma electrónica avanzada (Ley brasileña 14.063/2020) y cobro de boletos en cuotas. Configura `BRIO_SMTP_URL` para que los correos lleguen; sin él van a un archivo de registro. Consulta [docs/runbook.md](docs/runbook.md).

<div align="center">
  <img src="./docs/screenshots/editor.jpg" alt="Editor de Brio: formulario de ítems a la izquierda y vista previa del PDF A4 a la derecha" width="760">
</div>

<div align="center">
  <img src="./docs/assets/preview.gif" alt="Pantallas de Brio en secuencia: Hoy, lista de propuestas, editor con la vista previa del PDF y el enlace del cliente en el móvil" width="760">
</div>

## Qué es

Brio es un sistema de propuestas, no un formulario que imprime un PDF. Escribes la propuesta desde una plantilla, eliges al cliente, traes ítems del catálogo y el total, el descuento, el impuesto y las cuotas se calculan solos. La vista previa junto al formulario es el PDF real (portugués o inglés, dos paletas).

Envías un enlace. El cliente lee, comenta, acepta o rechaza sin crear cuenta. La versión enviada se bloquea; editar abre la versión 2 y el enlace anterior lo indica. La pantalla "Hoy" muestra cuánto espera respuesta y qué necesita atención, con un mensaje sugerido para copiar.

Stack: Next.js 16 (App Router, TypeScript), SQLite con `node:sqlite`, `@react-pdf/renderer` en el navegador. La IA es opcional y viene desactivada.

## Qué no es

- No es multiusuario: un propietario por espacio de trabajo.
- No escala horizontalmente: el límite de peticiones y la tarea de vencimiento viven en memoria.
- No es correo masivo: los correos se envían uno a uno por tu SMTP.
- No hace Pix, tarjetas ni facturación fiscal.
- La firma electrónica no es ICP-Brasil ni lleva sello de tiempo de confianza, y no es asesoría legal: haz revisar las plantillas de cláusulas por un abogado.

## Inicio rápido

Node 22.13 o superior.

```sh
git clone https://github.com/edsoncantuaria/proposta-pdf
cd proposta-pdf
npm ci
npm run dev        # http://localhost:3000
```

Crea una cuenta en la página de inicio, elige la plantilla "Projeto de site", selecciona un cliente y pulsa "Enviar proposta". Para datos de ejemplo, en otra terminal: `npm run seed`.

## Instalación

```sh
npm ci
npm run build
BRIO_SECRET="una-frase-larga-aleatoria" BRIO_BASE_URL="https://tu.dominio" npm start
```

O con Docker: `docker build -t brio .` y `docker run -p 3000:3000 -v brio-data:/data -e BRIO_SECRET=... -e BRIO_BASE_URL=... brio`. Las variables están en `.env.example`. `BRIO_SECRET` es obligatoria en producción y `BRIO_BASE_URL` debe usar `https`.

## Qué se valida

| Regla | Cubierta por |
| --- | --- |
| Dígitos verificadores de CPF y CNPJ | `tests/unit/br.test.ts` |
| Línea digitable del boleto (47/48 dígitos): dígitos verificadores, banco y vencimiento | `tests/unit/boleto.test.ts` |
| Aritmética de dinero en centavos: total, descuento, impuesto y cuotas | `tests/unit/money.test.ts` |
| Transiciones de estado de la propuesta (se bloquea al enviar, nueva versión al editar) | `tests/unit/status.test.ts`, `tests/integration/proposals.test.ts` |
| Integridad del PDF firmado y lectura del firmante | `tests/unit/pades.test.ts` |
| Autenticador (TOTP) y códigos de recuperación | `tests/integration/totp.test.ts` |
| Ciclo del cobro: abierto, pagado, vencido, cancelado | `tests/integration/charges.test.ts` |
| Accesibilidad (axe, color-contrast activo) y regresión visual en 1440 y 390 | `tests/e2e/a11y.spec.ts`, `tests/e2e/visual.spec.ts` |

## Cómo probar

```sh
npm run check      # glosario, tokens de diseño, lint, tipos, pruebas unitarias e integración
npm run build
npx playwright test  # pruebas de extremo a extremo, axe, regresión visual (requiere Google Chrome)
```

Los mismos comandos corren en `.github/workflows/ci.yml`.

## Capturas

Capturas reales en [`docs/screenshots`](docs/screenshots): editor, "Hoy", enlace público y lista de propuestas, en escritorio (1440) y móvil (390).

## Idiomas

La interfaz y el PDF están en portugués (por defecto) e inglés. El idioma sale de la cuenta, luego de la cookie `brio_lang` y luego del navegador. Esta guía existe también en [English](README.md) y [Português](README.pt-BR.md).

## Licencia

MIT. Consulta [LICENSE](LICENSE).
