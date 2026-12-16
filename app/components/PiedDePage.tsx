import Link from "next/link";
import Logo from "./Logo";
import ChoixLangue from "./ChoixLangue";
import { textes } from "@/lib/i18n/serveur";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";

// Les pages du site. Sans compte, chacune renvoie vers la connexion.
const liens = [
  { href: "/annonces", cle: "annonces" },
  { href: "/campus", cle: "campus" },
  { href: "/evenements", cle: "evenements" },
  { href: "/messagerie", cle: "messagerie" },
] as const;

// Pied de page de toutes les pages : ce qu'est le site, ses pages, ses engagements (les règles d'or), la langue.
// Couleurs du thème (bg-white, text-noir) : il suit le mode sombre tout seul.
export default async function PiedDePage() {
  const t = await textes();
  const p = t.piedDePage;
  return (
    <footer className="mt-auto border-t border-noir/10 bg-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.5fr]">
        <div className="flex flex-col items-start gap-4">
          <Logo />
          <p className="-rotate-2 font-manuscrit text-2xl text-rouge">{p.accroche}</p>
          <p className="max-w-sm leading-relaxed text-noir/70">{t.site.description}</p>
          <p className="max-w-sm text-sm text-noir/60">{p.reserve}</p>
        </div>

        <nav aria-label={p.explorer}>
          <h2 className="font-titres text-lg uppercase tracking-wide">{p.explorer}</h2>
          <ul className="mt-3 text-sm sm:space-y-2">
            {liens.map((lien) => (
              <li key={lien.href}>
                <Link href={lien.href} className={`inline-block py-2 text-noir/70 hover:text-rouge sm:py-0 ${focus}`}>
                  {t.entete.liens[lien.cle]}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/profil" className={`inline-block py-2 text-noir/70 hover:text-rouge sm:py-0 ${focus}`}>
                {t.menuCompte.monProfil}
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="font-titres text-lg uppercase tracking-wide">{p.engagements}</h2>
          <ul className="mt-3 space-y-2 text-sm text-noir/70">
            {p.listeEngagements.map((engagement) => (
              <li key={engagement} className="flex gap-2">
                <span aria-hidden className="text-rouge">✓</span>
                {engagement}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-noir/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-5 py-5 text-sm text-noir/60 sm:flex-row">
          <p>{p.signature}</p>
          <ChoixLangue />
        </div>
      </div>
    </footer>
  );
}
