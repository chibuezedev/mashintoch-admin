// Same key and default as the other Mashintoch sites.
export const THEME_KEY = "mt-theme";
export type ThemeChoice = "light" | "dark" | "system";
export const DEFAULT_THEME: ThemeChoice = "light";

// Runs before first paint, so a dark page never flashes light.
export const HEAD_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}document.documentElement.setAttribute('data-theme',t==='light'||t==='dark'||t==='system'?t:'${DEFAULT_THEME}')})()`;
