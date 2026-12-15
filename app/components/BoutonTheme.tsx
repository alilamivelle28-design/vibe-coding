"use client";

import { useSyncExternalStore } from "react";

// Bouton « Mode sombre / Mode clair » du menu du compte.
// Le thème est l'attribut data-theme de <html>, posé avant l'affichage par le script de app/layout.tsx.
// Le choix est gardé dans le navigateur (rien dans la base). Revenir au réglage de l'appareil efface le choix.

function abonner(rappel: () => void) {
  const observateur = new MutationObserver(rappel);
  observateur.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observateur.disconnect();
}

const lireTheme = () => document.documentElement.getAttribute("data-theme") ?? "light";

export default function BoutonTheme({ className }: { className?: string }) {
  const theme = useSyncExternalStore(abonner, lireTheme, () => "light");
  const sombre = theme === "dark";

  function basculer() {
    const nouveau = sombre ? "light" : "dark";
    const appareil = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    try {
      if (nouveau === appareil) localStorage.removeItem("theme");
      else localStorage.setItem("theme", nouveau);
    } catch {}
    document.documentElement.setAttribute("data-theme", nouveau);
  }

  return (
    <button type="button" onClick={basculer} className={className}>
      <span aria-hidden className="mr-2">{sombre ? "☀️" : "🌙"}</span>
      {sombre ? "Mode clair" : "Mode sombre"}
    </button>
  );
}
