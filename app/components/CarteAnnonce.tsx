import Link from "next/link";
import { CAMPUS, CATEGORIES, TYPES_ANNONCE, type Campus, type TypeAnnonce } from "@/lib/annonces";

export type Annonce = {
  id: string;
  auteur: string;
  type: TypeAnnonce;
  categorie: string;
  titre: string;
  description: string;
  remunere: boolean;
  campus: Campus | null;
  cree_le: string;
  profils_publics: { prenom: string; competences?: { libelle: string }[] } | null;
};

export const COLONNES_ANNONCE = "id, auteur, type, categorie, titre, description, remunere, campus, cree_le, profils_publics(prenom, competences(libelle))";

// Sur la carte, on montre quelques compétences de l'auteur (publiques, comme le prénom).
const COMPETENCES_SUR_CARTE = 4;

const dateCourte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });

export default function CarteAnnonce({ annonce, children }: { annonce: Annonce; children?: React.ReactNode }) {
  const propose = annonce.type === "propose";
  const competences = (annonce.profils_publics?.competences ?? []).map((c) => c.libelle);

  return (
    <article className="flex flex-col rounded-[28px] bg-gris p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className={`rounded-full px-2.5 py-1 text-white ${propose ? "bg-noir" : "bg-rouge"}`}>
          {TYPES_ANNONCE[annonce.type]}
        </span>
        <span className="rounded-full border border-noir px-2.5 py-1">{CATEGORIES[annonce.categorie]}</span>
        {annonce.campus && <span className="rounded-full bg-white px-2.5 py-1">📍 {CAMPUS[annonce.campus]}</span>}
        {annonce.remunere && <span className="rounded-full bg-ciel px-2.5 py-1">Rémunéré</span>}
      </div>
      <h2 className="mt-4 font-titres text-2xl uppercase leading-tight">{annonce.titre}</h2>
      <p className="mt-2 flex-1 whitespace-pre-line leading-relaxed text-noir/80">{annonce.description}</p>
      <p className="mt-4 text-sm text-noir/60">
        {/* Pas de lien ici : cette carte sert aussi à la pile « swipe », où un lien gênerait le glissement. */}
        Par <span className="font-semibold text-noir">{annonce.profils_publics?.prenom ?? "un étudiant"}</span>, le{" "}
        {dateCourte.format(new Date(annonce.cree_le))}
      </p>
      {competences.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold" aria-label="Ses compétences">
          {competences.slice(0, COMPETENCES_SUR_CARTE).map((c) => (
            <li key={c} className="rounded-full bg-ciel px-2.5 py-1">
              {c}
            </li>
          ))}
          {competences.length > COMPETENCES_SUR_CARTE && (
            <li className="rounded-full bg-white px-2.5 py-1">+{competences.length - COMPETENCES_SUR_CARTE}</li>
          )}
        </ul>
      )}
      {children}
    </article>
  );
}

// Version « ligne » pour le flux d'annonces : une annonce par ligne, sur toute la largeur.
// À gauche une vignette (je propose / je cherche), au milieu le texte, à droite (ou dessous sur téléphone) l'action.
export function LigneAnnonce({
  annonce,
  children,
  sansAuteur = false,
}: {
  annonce: Annonce;
  children?: React.ReactNode;
  // Sur le profil de l'auteur, inutile de répéter son prénom et ses compétences.
  sansAuteur?: boolean;
}) {
  const propose = annonce.type === "propose";
  const competences = (annonce.profils_publics?.competences ?? []).map((c) => c.libelle);

  return (
    <article className="flex overflow-hidden rounded-[20px] border border-noir/10 bg-white transition hover:border-noir/40">
      <div
        aria-hidden
        className={`flex w-1.5 shrink-0 items-center justify-center text-center text-white sm:w-40 sm:p-2 ${
          propose ? "bg-noir" : "bg-rouge"
        }`}
      >
        <p className="hidden -rotate-3 font-manuscrit text-3xl leading-none sm:block">{TYPES_ANNONCE[annonce.type]}</p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {/* Sur téléphone, la vignette devient un liseré : le type passe ici. Lu aussi par les lecteurs d'écran. */}
            <span className={`rounded-full px-2.5 py-0.5 text-white sm:sr-only ${propose ? "bg-noir" : "bg-rouge"}`}>
              {TYPES_ANNONCE[annonce.type]}
            </span>
            <span className="rounded-full border border-noir px-2.5 py-0.5">{CATEGORIES[annonce.categorie]}</span>
            {annonce.campus && (
              <span className="rounded-full bg-gris px-2.5 py-0.5">
                <span aria-hidden>📍 </span>
                <span className="sr-only">Campus de </span>
                {CAMPUS[annonce.campus]}
              </span>
            )}
            {annonce.remunere && <span className="rounded-full bg-ciel px-2.5 py-0.5">Rémunéré</span>}
          </div>
          <h2 className="mt-2 break-words font-titres text-xl uppercase leading-tight sm:text-2xl">{annonce.titre}</h2>
          <p className="mt-1 line-clamp-3 break-words leading-relaxed text-noir/80 sm:line-clamp-2">{annonce.description}</p>
          <p className="mt-2 text-sm text-noir/60">
            {sansAuteur ? (
              <>Le {dateCourte.format(new Date(annonce.cree_le))}</>
            ) : (
              <>
                Par <LienAuteur annonce={annonce} />
                {" · "}le {dateCourte.format(new Date(annonce.cree_le))}
              </>
            )}
          </p>
          {!sansAuteur && competences.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold" aria-label="Ses compétences">
              {competences.slice(0, COMPETENCES_SUR_CARTE).map((c) => (
                <li key={c} className="rounded-full bg-gris px-2.5 py-0.5">
                  {c}
                </li>
              ))}
              {competences.length > COMPETENCES_SUR_CARTE && (
                <li className="rounded-full bg-gris px-2.5 py-0.5">+{competences.length - COMPETENCES_SUR_CARTE}</li>
              )}
            </ul>
          )}
        </div>
        {children && <div className="sm:w-56 sm:shrink-0">{children}</div>}
      </div>
    </article>
  );
}

// Le prénom de l'auteur mène à son profil public (prénom, titre, compétences… jamais ses coordonnées).
function LienAuteur({ annonce }: { annonce: Annonce }) {
  return (
    <Link
      href={`/profil/${annonce.auteur}`}
      className="font-semibold text-noir underline decoration-noir/30 underline-offset-4 hover:text-rouge hover:decoration-rouge"
    >
      {annonce.profils_publics?.prenom ?? "un étudiant"}
    </Link>
  );
}
