import Link from "next/link";
import Avatar from "./Avatar";
import AnnoncesDuProfil from "./AnnoncesDuProfil";
import { COLONNES_ANNONCE, type Annonce } from "./CarteAnnonce";
import { CAMPUS } from "@/lib/annonces";
import {
  COLONNES_EXPERIENCE,
  COLONNES_PROFIL,
  ligneAlternance,
  PERSONNAGES,
  type Experience,
  type ProfilPublic,
} from "@/lib/profil";
import type { createClient } from "@/lib/supabase/server";
import { textes } from "@/lib/i18n/serveur";

type Supabase = Awaited<ReturnType<typeof createClient>>;

// Charge le profil public d'une personne : seulement des tables publiques pour les connectés
// (profils_publics, competences, experiences, annonces). Jamais profils_prives : aucune coordonnée ici.
// Renvoie null si la personne n'existe pas.
export async function chargerProfil(supabase: Supabase, id: string) {
  const [{ data: profil }, { data: competences }, { data: experiences }, { data: annonces }] = await Promise.all([
    supabase.from("profils_publics").select(COLONNES_PROFIL).eq("id", id).maybeSingle<ProfilPublic>(),
    supabase.from("competences").select("libelle").eq("utilisateur", id).order("cree_le").order("libelle"),
    supabase
      .from("experiences")
      .select(COLONNES_EXPERIENCE)
      .eq("utilisateur", id)
      .order("cree_le", { ascending: false })
      .overrideTypes<Experience[], { merge: false }>(),
    supabase
      .from("annonces")
      .select(COLONNES_ANNONCE)
      .eq("auteur", id)
      // Une annonce de tâche pourvue (événement) ne s'affiche plus.
      .eq("cloturee", false)
      .order("cree_le", { ascending: false })
      .overrideTypes<Annonce[], { merge: false }>(),
  ]);
  if (!profil) return null;
  return {
    profil,
    lienPhoto: await lienPhoto(supabase, profil.photo),
    competences: (competences ?? []).map((c: { libelle: string }) => c.libelle),
    experiences: experiences ?? [],
    annonces: annonces ?? [],
  };
}

// Les photos sont dans un espace privé : on crée un lien temporaire (1 h), seulement pour un étudiant connecté.
export async function lienPhoto(supabase: Supabase, chemin: string | null): Promise<string | null> {
  if (!chemin) return null;
  const { data } = await supabase.storage.from("photos").createSignedUrl(chemin, 3600);
  return data?.signedUrl ?? null;
}

// La fiche façon LinkedIn : en-tête (pastille, prénom, alternance, formation, campus), à propos,
// compétences, expériences, annonces. `estMoi` ajoute le bouton « Modifier le profil » et des conseils.
export default async function FicheProfil({
  donnees,
  moi,
  demandees = [],
}: {
  donnees: NonNullable<Awaited<ReturnType<typeof chargerProfil>>>;
  moi: string;
  demandees?: string[];
}) {
  const { profil, lienPhoto: photo, competences, experiences, annonces } = donnees;
  const estMoi = profil.id === moi;
  const textesSite = await textes();
  const t = textesSite.fiche;
  const moisAnnee = new Intl.DateTimeFormat(textesSite.locale, { month: "long", year: "numeric" });
  const alternance = ligneAlternance(profil, textesSite.alternance);
  // La bannière reprend les couleurs du personnage choisi (violet par défaut).
  const { corps, fond } = PERSONNAGES[profil.personnage ?? "violet"] ?? PERSONNAGES.violet;

  return (
    <div className="grid gap-6">
      <section className="overflow-hidden rounded-[28px] bg-white">
        <div
          aria-hidden
          className="h-24 sm:h-32 dark:opacity-60"
          style={{
            backgroundColor: fond,
            backgroundImage: `radial-gradient(circle at 85% 120%, ${corps} 0 30%, transparent 31%), radial-gradient(circle at 12% -30%, var(--jaune) 0 22%, transparent 23%)`,
          }}
        />
        <div className="px-6 pb-7 sm:px-8">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-4 sm:-mt-16">
            <Avatar
              prenom={profil.prenom}
              photo={photo}
              personnage={profil.personnage}
              accessoire={profil.accessoire}
              className="size-24 border-4 border-white text-4xl sm:size-32 sm:text-5xl"
            />
            {estMoi && (
              <Link
                href="/profil/modifier"
                className="bg-noir px-5 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge"
              >
                {t.modifierProfil}
              </Link>
            )}
          </div>
          <h1 className="mt-4 font-titres text-4xl uppercase sm:text-5xl">{profil.prenom}</h1>
          {alternance ? (
            <p className="mt-1 text-lg">{alternance}</p>
          ) : (
            estMoi &&
            !profil.alternance && (
              <p className="mt-1 text-noir/60">
                {t.enAlternance}{" "}
                <Link
                  href="/profil/modifier#profil-public"
                  className="font-semibold text-noir underline underline-offset-4 hover:text-rouge"
                >
                  {t.indiqueLe}
                </Link>
              </p>
            )
          )}
          {(profil.formation || profil.campus) && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              {profil.formation && <span className="text-noir/70">{profil.formation}</span>}
              {profil.campus && (
                <Link href="/campus" className="rounded-full bg-gris px-3 py-1 font-semibold hover:bg-lavande">
                  <span aria-hidden>📍 </span>{t.campusDe(CAMPUS[profil.campus] ?? profil.campus)}
                </Link>
              )}
            </div>
          )}
          {estMoi && !profil.campus && (
            <p className="mt-2 text-sm text-noir/60">
              <Link
                href="/profil/modifier#profil-public"
                className="font-semibold text-noir underline underline-offset-4 hover:text-rouge"
              >
                {t.choisisCampus}
              </Link>{" "}
              {t.pourTeTrouver}
            </p>
          )}
          <p className="mt-1 text-sm text-noir/50">{t.depuis(moisAnnee.format(new Date(profil.cree_le)))}</p>
        </div>
      </section>

      {(profil.a_propos || estMoi) && (
        <Bloc titre={t.aPropos} couleur="bg-jaune">
          {profil.a_propos ? (
            <p className="whitespace-pre-line leading-relaxed text-noir/85">{profil.a_propos}</p>
          ) : (
            <Vide lien="/profil/modifier#profil-public" completer={t.completer}>{t.presenteToi}</Vide>
          )}
        </Bloc>
      )}

      {(competences.length > 0 || estMoi) && (
        <Bloc titre={t.competences} couleur="bg-violet">
          {competences.length ? (
            <ul className="flex flex-wrap gap-2">
              {competences.map((c) => (
                <li key={c} className="rounded-full bg-lavande px-3 py-1 text-sm font-semibold">
                  {c}
                </li>
              ))}
            </ul>
          ) : (
            <Vide lien="/profil/modifier#mes-competences" completer={t.completer}>{t.deposeCv}</Vide>
          )}
        </Bloc>
      )}

      {(experiences.length > 0 || estMoi) && (
        <Bloc titre={t.experiences} couleur="bg-caramel">
          {experiences.length ? (
            <ol className="grid gap-5">
              {experiences.map((e) => (
                <li key={e.id} className="flex gap-4">
                  <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-full bg-violet-fonce" />
                  <div className="min-w-0">
                    <p className="font-semibold">{e.intitule}</p>
                    {(e.structure || e.periode) && (
                      <p className="text-sm text-noir/70">{[e.structure, e.periode].filter(Boolean).join(" · ")}</p>
                    )}
                    {e.description && (
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-noir/85">{e.description}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <Vide lien="/profil/modifier#mes-experiences" completer={t.completer}>{t.ajouteExperiences}</Vide>
          )}
        </Bloc>
      )}

      <Bloc couleur="bg-rouge" titre={estMoi ? t.mesAnnonces : t.annoncesDe(profil.prenom)}>
        {annonces.length ? (
          <AnnoncesDuProfil annonces={annonces} moi={moi} demandees={demandees} />
        ) : (
          <p className="text-noir/70">
            {estMoi ? t.aucuneAnnonceMoi : t.aucuneAnnonce(profil.prenom)}
          </p>
        )}
      </Bloc>

      {!estMoi && (
        <p className="text-center text-sm text-noir/60">
          {t.coordonneesPrivees(profil.prenom)}
        </p>
      )}
    </div>
  );
}

// Chaque bloc a sa pastille de couleur (palette ESP) devant le titre.
function Bloc({ titre, couleur, children }: { titre: string; couleur: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[28px] bg-white px-6 py-6 sm:px-8">
      <h2 className="mb-4 flex items-center gap-3 font-titres text-2xl uppercase">
        <span aria-hidden className={`h-3 w-8 rounded-full ${couleur}`} />
        {titre}
      </h2>
      {children}
    </section>
  );
}

function Vide({ lien, completer, children }: { lien: string; completer: string; children: React.ReactNode }) {
  return (
    <p className="text-noir/60">
      {children}{" "}
      <Link href={lien} className="font-semibold text-noir underline underline-offset-4 hover:text-rouge">
        {completer}
      </Link>
    </p>
  );
}
