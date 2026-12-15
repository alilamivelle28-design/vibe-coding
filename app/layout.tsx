import type { Metadata } from "next";
import { Anton, Caveat_Brush, Figtree } from "next/font/google";
import "./globals.css";

const titres = Anton({
  variable: "--police-titres",
  subsets: ["latin"],
  weight: "400",
});

const manuscrit = Caveat_Brush({
  variable: "--police-manuscrit",
  subsets: ["latin"],
  weight: "400",
});

const texte = Figtree({
  variable: "--police-texte",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "L'entraide du campus",
  description: "Propose ce que tu sais faire, trouve ce dont tu as besoin.",
};

// Thème appliqué avant l'affichage (pas de flash) : le choix gardé dans le navigateur,
// sinon le réglage de l'appareil, suivi en direct tant qu'aucun choix n'est gardé.
const scriptTheme = `(function(){try{var h=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");function a(){var t=localStorage.getItem("theme");h.setAttribute("data-theme",t==="dark"||t==="light"?t:m.matches?"dark":"light")}a();m.addEventListener("change",a)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${titres.variable} ${manuscrit.variable} ${texte.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTheme }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
