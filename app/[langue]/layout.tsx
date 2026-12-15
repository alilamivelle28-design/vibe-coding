import type { Metadata } from "next";
import { Anton, Caveat_Brush, Figtree } from "next/font/google";
import { notFound } from "next/navigation";
import "../globals.css";
import { FournisseurLangue } from "@/lib/i18n/client";
import { DICTIONNAIRES } from "@/lib/i18n/textes";
import { estLangue, LANGUES } from "@/lib/i18n/langues";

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

// Une version de chaque page par langue (fr, en, es), préparée à l'avance.
export function generateStaticParams() {
  return LANGUES.map((langue) => ({ langue }));
}

export async function generateMetadata({ params }: LayoutProps<"/[langue]">): Promise<Metadata> {
  const { langue } = await params;
  const t = DICTIONNAIRES[estLangue(langue) ? langue : "fr"];
  return { title: t.site.titre, description: t.site.description };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[langue]">) {
  const { langue } = await params;
  if (!estLangue(langue)) notFound();
  return (
    <html
      lang={langue}
      className={`${titres.variable} ${manuscrit.variable} ${texte.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <FournisseurLangue langue={langue}>{children}</FournisseurLangue>
      </body>
    </html>
  );
}
