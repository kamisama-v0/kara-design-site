import React, { useSyncExternalStore } from "react";
import "./theme.css";

type Theme = "light" | "dark";
const THEME_KEY = "kara-color-theme";
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const root = document.documentElement;
let explicitTheme: Theme | undefined;

const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";
function readSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return isTheme(saved) ? saved : undefined;
  } catch {
    return undefined;
  }
}

function applyTheme(theme: Theme) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  root.style.backgroundColor = theme === "dark" ? root.dataset.themeDark ?? "#191a17" : root.dataset.themeLight ?? "#f2f1e9";
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", root.style.backgroundColor);
  window.dispatchEvent(new Event("kara-themechange"));
}

function syncTheme() {
  applyTheme(explicitTheme ?? (systemTheme.matches ? "dark" : "light"));
}

explicitTheme = readSavedTheme();
syncTheme();
systemTheme.addEventListener("change", () => { if (!explicitTheme) syncTheme(); });
window.addEventListener("storage", (event) => {
  if (event.key === THEME_KEY || event.key === null) {
    explicitTheme = readSavedTheme();
    syncTheme();
  }
});

function subscribe(listener: () => void) {
  window.addEventListener("kara-themechange", listener);
  return () => window.removeEventListener("kara-themechange", listener);
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => root.dataset.theme === "dark");
  function toggle() {
    const theme = dark ? "light" : "dark";
    explicitTheme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
    applyTheme(theme);
  }
  return (
    <button className="theme-toggle" type="button" aria-label="Dark mode" aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={toggle}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {dark
          ? <><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2m0 15v2m9.5-9.5h-2m-15 0h-2m16.2-6.7-1.4 1.4M6.7 17.3l-1.4 1.4m13.4 0-1.4-1.4M6.7 6.7 5.3 5.3"/></>
          : <path d="M20.7 14.2A8.8 8.8 0 0 1 9.8 3.3a8.8 8.8 0 1 0 10.9 10.9Z"/>}
      </svg>
    </button>
  );
}
