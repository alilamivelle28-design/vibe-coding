import Link from "next/link";
import Avatar from "./Avatar";
import { CAMPUS, choixStable, type Campus, type TypeAnnonce } from "@/lib/annonces";
import { ligneAlternance, PERSONNAGES, type Accessoire, type Personnage } from "@/lib/profil";
import type { Dictionnaire } from "@/lib/i18n/textes";

export type Annonce = {
  id: string;
  auteur: string;
  type: TypeAnnonce;
  categorie: string;
  titre: string;
  description: string;
  remunere: boolean;
  campus: Campus | null;
  // Rempli par la base quand l'annonce vient d'une tâche d'un événement de l'école (014_evenements.sql).
  evenement?: string | null;
  cree_le: string;
  // Dernière modification : 30 jours sans, l'annonce expire (lib/annonces.ts).
  modifie_le?: string;
  // L'auteur : seulement des champs PUBLICS (profils_publics), jamais ses coordonnées.
  profils_publics: {
    prenom: string;
    personnage?: Personnage | null;
    accessoire?: Accessoire | null;
    photo?: string | null;
    campus?: Campus | null;
    formation?: string | null;
    alternance?: boolean;
    alternance_entreprise?: string | null;
    alternance_poste?: string | null;
    competences?: { libelle: string }[];
  } | null;
  // Lien temporaire vers la photo de l'auteur (espace privé), ajouté côté serveur : voir photosAnnonces.ts.
  lienPhoto?: string | null;
};

export const COLONNES_ANNONCE =
  "id, auteur, type, categorie, titre, description, remunere, campus, evenement, cree_le, modifie_le, profils_publics(prenom, personnage, accessoire, photo, campus, formation, alternance, alternance_entreprise, alternance_poste, competences(libelle))";

// Couleurs du type d'annonce, prises dans la palette ESP : violet pour « Je propose », jaune pour « Je cherche ».
export const COULEUR_TYPE: Record<TypeAnnonce, string> = {
  propose: "bg-violet text-noir",
  cherche: "bg-jaune text-noir",
};

// Sur la carte, on montre quelques compétences de l'auteur (publiques, comme le prénom).
const COMPETENCES_SUR_CARTE = 4;

// L'étiquette du type vue par celui qui lit : « Je propose » sur mes annonces ; sur celles des autres,
// une étiquette drôle tirée de la liste du dictionnaire, toujours la même pour une annonce donnée.
// Sans `moi` (page qui ne sait pas qui lit), on garde « Je propose ».
export function etiquetteType(t: Dictionnaire, annonce: Annonce, moi?: string): string {
  if (moi === undefined || annonce.auteur === moi) return t.listes.types[annonce.type];
  const liste = t.listes.etiquettesAutre[annonce.type];
  return liste[choixStable(annonce.id, liste.length)];
}

// Les textes (`t`) viennent du parent : ce composant sert côté serveur comme côté client.
const dateCourte = (t: Dictionnaire, date: string) =>
  new Intl.DateTimeFormat(t.locale, { day: "numeric", month: "long" }).format(new Date(date));

export default function CarteAnnonce({
  annonce,
  t: textesSite,
  moi,
  children,
}: {
  annonce: Annonce;
  t: Dictionnaire;
  // La personne connectée, pour écrire l'étiquette de son point de vue.
  moi?: string;
  children?: React.ReactNode;
}) {
  const t = textesSite.annonces;
  const listes = textesSite.listes;
  const competences = (annonce.profils_publics?.competences ?? []).map((c) => c.libelle);
  const { corps } = couleursAuteur(annonce);

  return (
    // Le liseré du haut prend la couleur du personnage de l'auteur.
    <article
      className="flex flex-col rounded-[28px] border-t-8 bg-white p-6 shadow-sm"
      style={{ borderTopColor: corps }}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className={`rounded-full px-2.5 py-1 ${COULEUR_TYPE[annonce.type]}`}>{etiquetteType(textesSite, annonce, moi)}</span>
        <span className="rounded-full border border-noir px-2.5 py-1">{listes.categories[annonce.categorie]}</span>
        {annonce.campus && <span className="rounded-full bg-white px-2.5 py-1">📍 {CAMPUS[annonce.campus]}</span>}
        {annonce.remunere && <span className="rounded-full bg-caramel-fonce px-2.5 py-1 text-white">{t.remunere}</span>}
        {annonce.evenement && <span className="rounded-full bg-rouge px-2.5 py-1 text-white">{t.evenementEcole}</span>}
      </div>
      <h2 className="mt-4 font-titres text-2xl uppercase leading-tight">{annonce.titre}</h2>
      <p className="mt-2 flex-1 whitespace-pre-line leading-relaxed text-noir/80">{annonce.description}</p>
      {/* Pas de lien ici : cette carte sert aussi à la pile « swipe », où un lien gênerait le glissement. */}
      <div className="mt-4">
        <BandeauAuteur t={textesSite} annonce={annonce} lien={false} />
      </div>
      <p className="mt-2 text-xs text-noir/60">{t.publieeLe(dateCourte(textesSite, annonce.cree_le))}</p>
      {competences.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold" aria-label={t.sesCompetences}>
          {competences.slice(0, COMPETENCES_SUR_CARTE).map((c) => (
            <li key={c} className="rounded-full bg-lavande px-2.5 py-1">
              {c}
            </li>
          ))}
          {competences.length > COMPETENCES_SUR_CARTE && (
            <li className="rounded-full bg-gris px-2.5 py-1">+{competences.length - COMPETENCES_SUR_CARTE}</li>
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
  t: textesSite,
  children,
  jauge,
  moi,
  sansAuteur = false,
  favori,
}: {
  annonce: Annonce;
  t: Dictionnaire;
  moi?: string;
  children?: React.ReactNode;
  // En haut à droite : le cœur « Ajouter aux favoris » (BoutonFavori).
  favori?: React.ReactNode;
  // Sous le texte : la jauge « ce que tu y gagnes » (annonces « Je cherche » des autres).
  jauge?: React.ReactNode;
  // Sur le profil de l'auteur, inutile de répéter son prénom et ses compétences.
  sansAuteur?: boolean;
}) {
  const competences = (annonce.profils_publics?.competences ?? []).map((c) => c.libelle);
  const { corps } = couleursAuteur(annonce);
  const t = textesSite.annonces;
  const listes = textesSite.listes;

  return (
    <article
      className="flex overflow-hidden rounded-[20px] border-2 border-noir/10 bg-white transition hover:border-[var(--couleur-auteur)]"
      style={{ "--couleur-auteur": corps } as React.CSSProperties}
    >
      <div
        aria-hidden
        className={`flex w-2 shrink-0 items-center justify-center text-center sm:w-40 sm:p-2 ${COULEUR_TYPE[annonce.type]}`}
      >
        <p className="hidden -rotate-3 break-words font-manuscrit text-3xl leading-none sm:block">{listes.typesCourts[annonce.type]}</p>
      </div>
      <div className="relative flex min-w-0 flex-1 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        {favori && <div className="absolute right-1.5 top-1.5 z-10">{favori}</div>}
        <div className={`min-w-0 flex-1 ${favori ? "pr-10" : ""}`}>
          {!sansAuteur && (
            <div className="mb-3 flex">
              <BandeauAuteur t={textesSite} annonce={annonce} />
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {/* La vignette de gauche dit « Offre » ou « Demande » ; ici l'étiquette drôle (ou « Je propose » sur mes annonces). */}
            <span className={`rounded-full px-2.5 py-0.5 ${COULEUR_TYPE[annonce.type]}`}>
              {etiquetteType(textesSite, annonce, moi)}
            </span>
            <span className="rounded-full border border-noir px-2.5 py-0.5">{listes.categories[annonce.categorie]}</span>
            {annonce.campus && (
              <span className="rounded-full bg-gris px-2.5 py-0.5">
                <span aria-hidden>📍 </span>
                <span className="sr-only">{t.campusDe}</span>
                {CAMPUS[annonce.campus]}
              </span>
            )}
            {annonce.remunere && (
              <span className="rounded-full bg-caramel-fonce px-2.5 py-0.5 text-white">{t.remunere}</span>
            )}
            {annonce.evenement && (
              <span className="rounded-full bg-rouge px-2.5 py-0.5 text-white">{t.evenementEcole}</span>
            )}
          </div>
          <h2 className="mt-2 break-words font-titres text-xl uppercase leading-tight sm:text-2xl">{annonce.titre}</h2>
          <p className="mt-1 line-clamp-3 break-words leading-relaxed text-noir/80 sm:line-clamp-2">
            {annonce.description}
          </p>
          <p className="mt-2 text-xs text-noir/60">{t.publieeLe(dateCourte(textesSite, annonce.cree_le))}</p>
          {!sansAuteur && competences.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold" aria-label={t.sesCompetences}>
              {competences.slice(0, COMPETENCES_SUR_CARTE).map((c) => (
                <li key={c} className="rounded-full bg-lavande px-2.5 py-0.5">
                  {c}
                </li>
              ))}
              {competences.length > COMPETENCES_SUR_CARTE && (
                <li className="rounded-full bg-lavande px-2.5 py-0.5">+{competences.length - COMPETENCES_SUR_CARTE}</li>
              )}
            </ul>
          )}
          {jauge}
        </div>
        {children && <div className="sm:w-56 sm:shrink-0">{children}</div>}
      </div>
    </article>
  );
}

// Le prénom de l'auteur mène à son profil public (prénom, titre, compétences… jamais ses coordonnées).
function LienAuteur({ annonce, unEtudiant }: { annonce: Annonce; unEtudiant: string }) {
  return (
    <Link
      href={`/profil/${annonce.auteur}`}
      className="font-semibold text-noir underline decoration-noir/30 underline-offset-4 hover:text-rouge hover:decoration-rouge"
    >
      {annonce.profils_publics?.prenom ?? unEtudiant}
    </Link>
  );
}

// Les couleurs de l'auteur : celles de son personnage (violet par défaut), pour teinter son bandeau.
function couleursAuteur(annonce: Annonce) {
  const p = annonce.profils_publics?.personnage;
  return PERSONNAGES[p && p in PERSONNAGES ? p : "violet"];
}

// Le bandeau de l'auteur : sa pdp (photo, sinon personnage), son prénom, puis alternance, formation et campus.
// Uniquement des infos publiques. `lien` : le prénom mène au profil (pas dans la pile swipe, où un lien gênerait).
export function BandeauAuteur({ annonce, t, lien = true }: { annonce: Annonce; t: Dictionnaire; lien?: boolean }) {
  const auteur = annonce.profils_publics;
  const prenom = auteur?.prenom ?? t.commun.unEtudiant;
  const { corps, rayures } = couleursAuteur(annonce);
  const details = [
    auteur &&
      ligneAlternance(
        {
          alternance: auteur.alternance ?? false,
          alternance_entreprise: auteur.alternance_entreprise ?? null,
          alternance_poste: auteur.alternance_poste ?? null,
        },
        t.alternance,
      ),
    auteur?.formation,
    auteur?.campus && `📍\u00a0${CAMPUS[auteur.campus] ?? auteur.campus}`,
  ].filter(Boolean);

  return (
    <div
      className="flex min-w-0 items-center gap-3 rounded-[28px] py-1.5 pl-1.5 pr-4"
      // Fond : une teinte claire de la couleur du personnage (texte lisible), contour : ses rayures.
      style={{ backgroundColor: `color-mix(in srgb, ${corps} 30%, var(--carte))`, boxShadow: `inset 0 0 0 2px ${rayures}` }}
    >
      <Avatar
        prenom={prenom}
        photo={annonce.lienPhoto ?? null}
        personnage={auteur?.personnage ?? (auteur?.photo ? null : "violet")}
        accessoire={auteur?.accessoire ?? null}
        className="size-11 border-2 border-white text-lg"
      />
      <div className="min-w-0 leading-tight">
        {lien ? <LienAuteur annonce={annonce} unEtudiant={t.commun.unEtudiant} /> : <span className="font-semibold text-noir">{prenom}</span>}
        {details.length > 0 && <p className="line-clamp-2 text-xs text-noir/75">{details.join("\u00a0· ")}</p>}
      </div>
    </div>
  );
}
