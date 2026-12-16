import { Suspense } from "react";
import Logo from "@/app/components/Logo";
import FormulaireConnexion from "@/app/components/FormulaireConnexion";
import Telephones from "@/app/components/Telephones";
import ChoixLangue from "@/app/components/ChoixLangue";
import BoutonFonctionnement from "@/app/components/BoutonFonctionnement";
import FenetreFonctionnement from "@/app/components/FenetreFonctionnement";
import { textes } from "@/lib/i18n/serveur";
import { createClient } from "@/lib/supabase/server";
import { CAMPUS } from "@/lib/annonces";

// Les vrais chiffres du site (fonction chiffres_vitrine, migration 015) : deux nombres, rien d'autre.
// Si la fonction n'existe pas encore ou si la base ne répond pas, la bande des chiffres n'est pas affichée.
async function chiffresVitrine(): Promise<{ annonces: number; etudiants: number } | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("chiffres_vitrine");
    const ligne = Array.isArray(data) ? data[0] : null;
    if (error || !ligne) return null;
    return { annonces: Number(ligne.annonces) || 0, etudiants: Number(ligne.etudiants) || 0 };
  } catch {
    return null;
  }
}

async function BandeChiffres() {
  const [v, chiffres] = await Promise.all([textes().then((t) => t.vitrine), chiffresVitrine()]);
  if (!chiffres) return null;
  return (
    <section aria-label={v.chiffresTitre} className="mx-auto w-full max-w-6xl px-5 pt-14">
      <p className="font-manuscrit text-3xl text-rouge">{v.chiffresTitre}</p>
      <dl className="mt-4 grid grid-cols-3 gap-3 sm:gap-5">
        {[
          { nombre: chiffres.annonces, libelle: v.chiffreAnnonces(chiffres.annonces), fond: "bg-lavande" },
          { nombre: chiffres.etudiants, libelle: v.chiffreEtudiants(chiffres.etudiants), fond: "bg-jaune" },
          { nombre: Object.keys(CAMPUS).length, libelle: v.chiffreCampus, fond: "bg-gris" },
        ].map((chiffre) => (
          <div key={chiffre.libelle} className={`flex flex-col-reverse rounded-[24px] p-4 sm:p-7 ${chiffre.fond}`}>
            <dt className="mt-1 text-sm leading-snug text-noir/70 sm:text-base">{chiffre.libelle}</dt>
            <dd className="font-titres text-4xl leading-none sm:text-6xl">{chiffre.nombre}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default async function Home() {
  const t = await textes();
  const v = t.vitrine;
  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <a href="#">
          <Logo />
        </a>
        <nav className="flex items-center gap-5 text-sm font-semibold uppercase tracking-wide">
          <a href="#solutions" className="hidden hover:text-rouge sm:inline">{v.lienSolutions}</a>
          <FenetreFonctionnement classeLien="hidden font-semibold uppercase tracking-wide hover:text-rouge sm:inline" />
          <ChoixLangue className="hidden sm:flex" />
          <a href="#connexion" className="border border-noir px-4 py-2 hover:bg-noir hover:text-white">
            {v.lienConnexion}
          </a>
        </nav>
      </header>
      {/* Sur téléphone, « Comment ça marche » et le choix de la langue passent sous l'en-tête (il n'y a pas la place à côté du logo). */}
      <div className="-mt-3 mb-2 flex items-center justify-between px-5 sm:hidden">
        <BoutonFonctionnement className="text-xs font-semibold uppercase tracking-wide underline underline-offset-4 hover:text-rouge" />
        <ChoixLangue />
      </div>

      <main className="flex-1">
        {/* Connexion + aperçu de l'interface */}
        <section className="mx-auto w-full max-w-6xl px-3 sm:px-5">
          <div className="grid items-center gap-10 overflow-hidden rounded-[32px] bg-ciel px-6 py-10 sm:px-10 sm:py-14 lg:grid-cols-2">
            <div className="flex flex-col items-start gap-5">
              <h1 className="font-titres text-5xl uppercase leading-[0.95] text-blanc sm:text-7xl">
                {v.titre1}
                <br />
                {v.titre2}
              </h1>
              <p className="-mt-1 -rotate-2 font-manuscrit text-4xl text-rouge sm:text-5xl">
                {v.accroche}
              </p>
              <p className="max-w-md text-lg leading-relaxed text-noir/80">
                {v.intro}
              </p>
              <FormulaireConnexion />
            </div>
            <Telephones />
          </div>
        </section>

        {/* Les vrais chiffres (chargés à part : le reste de la page s'affiche sans les attendre) */}
        <Suspense fallback={null}>
          <BandeChiffres />
        </Suspense>

        {/* Les deux solutions */}
        <section id="solutions" className="mx-auto w-full max-w-6xl px-5 py-20">
          <h2 className="font-titres text-4xl uppercase leading-[1.1] sm:text-5xl">
            {v.solutionsTitre1}
            <br />
            {v.solutionsTitre2}
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <article className="relative overflow-hidden rounded-[28px] bg-jaune p-7 sm:p-9">
              <p className="font-manuscrit text-2xl text-rouge">{v.jeCherche}</p>
              <h3 className="mt-1 font-titres text-3xl uppercase">{v.demanderAide}</h3>
              <p className="mt-3 max-w-xs leading-relaxed text-noir/70">
                {v.demanderAideTexte}
              </p>
              <a href="#connexion" className="mt-6 inline-block text-sm font-bold uppercase tracking-wide hover:text-rouge">
                {v.seConnecterPourPublier} →
              </a>
              <div aria-hidden className="absolute hidden md:block -bottom-10 -right-6 h-40 w-40 rounded-full bg-rouge/90" />
              <div aria-hidden className="absolute hidden md:block -bottom-6 right-24 h-24 w-24 rotate-12 rounded-3xl bg-noir" />
            </article>
            <article className="relative overflow-hidden rounded-[28px] bg-lavande p-7 sm:p-9">
              <p className="font-manuscrit text-2xl text-violet-fonce">{v.jePropose}</p>
              <h3 className="mt-1 font-titres text-3xl uppercase">{v.proposerService}</h3>
              <p className="mt-3 max-w-xs leading-relaxed text-noir/70">
                {v.proposerServiceTexte}
              </p>
              <a href="#connexion" className="mt-6 inline-block text-sm font-bold uppercase tracking-wide hover:text-rouge">
                {v.seConnecterPourPublier} →
              </a>
              <div aria-hidden className="absolute hidden md:block -bottom-12 -right-4 h-44 w-44 rounded-[40%] bg-violet" />
              <div aria-hidden className="absolute hidden md:block bottom-6 right-28 h-16 w-16 rounded-full border-[6px] border-noir" />
            </article>
          </div>
        </section>

      </main>

      <footer className="border-t border-noir/10 py-8 text-center text-sm text-noir/60">
        {t.site.piedDePage}
      </footer>
    </>
  );
}
