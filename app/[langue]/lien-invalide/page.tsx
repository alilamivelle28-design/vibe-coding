import Link from "next/link";
import { textes } from "@/lib/i18n/serveur";

export default async function LienInvalide() {
  const t = (await textes()).pages;
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-5 py-16">
      <h1 className="font-titres text-4xl uppercase">{t.lienInvalideTitre}</h1>
      <p className="leading-relaxed text-noir/70">
        {t.lienInvalideTexte}
      </p>
      <Link href="/#connexion" className="bg-noir px-5 py-3 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge">
        {t.retourConnexion} →
      </Link>
    </main>
  );
}
