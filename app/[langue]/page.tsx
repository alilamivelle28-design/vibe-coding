import Logo from "@/app/components/Logo";
import FormulaireConnexion from "@/app/components/FormulaireConnexion";
import Telephones from "@/app/components/Telephones";
import ChoixLangue from "@/app/components/ChoixLangue";
import { textes } from "@/lib/i18n/serveur";

// Une couleur de la palette ESP par étape (texte lisible sur chaque fond).
const PASTILLES_ETAPES = ["bg-rouge text-white", "bg-violet text-noir", "bg-jaune text-noir", "bg-caramel-fonce text-white"];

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
          <a href="#fonctionnement" className="hidden hover:text-rouge sm:inline">{v.lienFonctionnement}</a>
          <ChoixLangue className="hidden sm:flex" />
          <a href="#connexion" className="border border-noir px-4 py-2 hover:bg-noir hover:text-white">
            {v.lienConnexion}
          </a>
        </nav>
      </header>
      {/* Sur téléphone, le choix de la langue passe sous l'en-tête (il n'y a pas la place à côté du logo). */}
      <ChoixLangue className="-mt-3 mb-2 justify-end px-5 sm:hidden" />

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

        {/* Les deux solutions */}
        <section id="solutions" className="mx-auto w-full max-w-6xl px-5 pt-20">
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

        {/* Comment ça marche */}
        <section id="fonctionnement" className="mx-auto w-full max-w-6xl px-5 py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="font-titres text-4xl uppercase leading-[1.1] sm:text-5xl">
                {v.fonctionnementTitre1}
                <br />
                {v.fonctionnementTitre2}
              </h2>
              <p className="mt-4 max-w-xs leading-relaxed text-noir/70">
                {v.fonctionnementIntro}
              </p>
            </div>
            <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {v.etapes.map((etape, i) => (
                <li key={etape.titre} className="flex gap-4">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-titres text-lg ${PASTILLES_ETAPES[i]}`}>
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{etape.titre}</h3>
                    <p className="mt-1 leading-relaxed text-noir/70">{etape.texte}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-noir/10 py-8 text-center text-sm text-noir/60">
        {t.site.piedDePage}
      </footer>
    </>
  );
}
