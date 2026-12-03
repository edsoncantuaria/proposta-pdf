export const THEME_KEY = "pp-theme";

/** Roda antes da pintura: evita o lampejo de tema errado. Sem JS, vale o tema claro. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;
