import Link from "next/link";
import Avatar from "./Avatar";
import AnnoncesDuProfil from "./AnnoncesDuProfil";
import { COLONNES_ANNONCE, type Annonce } from "./CarteAnnonce";
import { CAMPUS } from "@/lib/annonces";
import { EMOJIS_BADGE, formaterMoyenne, MEDAILLES, MISSIONS_BADGE, type Avis, type Badge, type StatsProfil } from "@/lib/notes";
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
  const [
    { data: profil },
    { data: competences },
    { data: experiences },
    { data: annonces },
    { data: stats },
    { data: avis },
    { data: badges },
  ] = await Promise.all([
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
    // Notes, avis et badges (016_notes.sql) : jamais l'auteur d'une note.
    supabase.rpc("stats_profil", { profil_id: id }).maybeSingle<StatsProfil>(),
    supabase.rpc("avis_profil", { profil_id: id }).limit(5),
    supabase.rpc("badges_profil", { profil_id: id }),
  ]);
  if (!profil) return null;
  return {
    profil,
    lienPhoto: await lienPhoto(supabase, profil.photo),
    competences: (competences ?? []).map((c: { libelle: string }) => c.libelle),
    experiences: experiences ?? [],
    annonces: annonces ?? [],
    stats: stats ?? { moyenne: null, nb_notes: 0, nb_missions: 0 },
    avis: (avis ?? []) as Avis[],
    badges: (badges ?? []) as Badge[],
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
  const { profil, lienPhoto: photo, competences, experiences, annonces, stats, avis, badges } = donnees;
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
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-semibold">
              {stats.nb_notes > 0 ? (
t.noteMoyenne(formaterMoyenne(stats.moyenne, textesSite.locale), stats.nb_notes)
              ) : (
                <span className="text-noir/60">{t.pasEncoreNote}</span>
              )}
            </span>
            <span className="text-noir/70">{t.missions(stats.nb_missions)}</span>
            {badges.map((b) => (
              <span key={b.categorie} title={`${t.badgesDroles[b.categorie]?.nom ?? t.niveaux[b.niveau]} · ${t.badge(textesSite.listes.categories[b.categorie] ?? b.categorie, b.missions)}`} aria-hidden>
                {MEDAILLES[b.niveau]}
              </span>
            ))}
          </p>
          <p className="mt-1 text-sm text-noir/50">{t.depuis(moisAnnee.format(new Date(profil.cree_le)))}</p>
        </div>
      </section>

      {(stats.nb_notes > 0 || badges.length > 0 || estMoi) && (
        <Bloc titre={t.avisEtBadges} couleur="bg-caramel">
          <h3 className="text-xs font-bold uppercase tracking-wide text-noir/60">{t.badges}</h3>
          {badges.length ? (
            <ul className="mt-2 grid gap-3 sm:grid-cols-2">
              {badges.map((b) => {
                const drole = t.badgesDroles[b.categorie];
                return (
                  <li
                    key={b.categorie}
                    className={`flex items-start gap-3 rounded-2xl p-4 ${b.niveau === "or" ? "bg-jaune/70" : b.niveau === "argent" ? "bg-gris" : "bg-rose"}`}
                  >
                    <span aria-hidden className="relative grid size-14 shrink-0 place-items-center rounded-full bg-white text-3xl">
                      {EMOJIS_BADGE[b.categorie] ?? "⭐"}
                      <span className="absolute -bottom-1 -right-1 text-xl leading-none">{MEDAILLES[b.niveau]}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-noir/70">
                        <span className="sr-only">{t.niveaux[b.niveau]} : </span>
                        {t.titresNiveau[b.niveau]}
                      </span>
                      <span className="block font-titres text-xl uppercase leading-tight">{drole?.nom ?? textesSite.listes.categories[b.categorie] ?? b.categorie}</span>
                      {drole && <span className="block font-manuscrit text-lg leading-snug text-rouge">{drole.slogan}</span>}
                      <span className="mt-1 block text-xs text-noir/70">
                        {textesSite.listes.categories[b.categorie] ?? b.categorie} · {t.missionsBadge(b.missions)}
                        {b.moyenne !== null && <> · {formaterMoyenne(b.moyenne, textesSite.locale)} ★</>}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-noir/60">{t.aucunBadge(MISSIONS_BADGE)}</p>
          )}
          {/* Tous les badges encore à gagner, grisés : un par catégorie d'annonce. */}
          {(() => {
            const gagnes = new Set(badges.map((b) => b.categorie));
            const restants = Object.keys(textesSite.listes.categories).filter((c) => !gagnes.has(c));
            if (!restants.length) return <p className="mt-3 font-manuscrit text-xl text-rouge">{t.collectionComplete}</p>;
            return (
              <>
                <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-noir/60">{t.aDebloquer(restants.length)}</h3>
                <p className="font-manuscrit text-lg text-rouge">{t.aDebloquerIntro}</p>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {restants.map((c) => {
                    const drole = t.badgesDroles[c];
                    return (
                      <li key={c} className="flex items-start gap-3 rounded-2xl border border-dashed border-noir/25 p-3 text-noir/55">
                        <span aria-hidden className="relative grid size-11 shrink-0 place-items-center rounded-full bg-gris text-2xl opacity-60 grayscale">
                          {EMOJIS_BADGE[c] ?? "⭐"}
                          <span className="absolute -bottom-1 -right-1 text-sm leading-none grayscale-0">🔒</span>
                        </span>
                        <span className="min-w-0">
                          <span className="block font-titres text-lg uppercase leading-tight">{drole?.nom ?? textesSite.listes.categories[c]}</span>
                          {drole && <span className="block text-xs italic leading-snug">{drole.slogan}</span>}
                          <span className="mt-1 block text-[11px] font-semibold uppercase tracking-wide">
                            {t.verrou(MISSIONS_BADGE, textesSite.listes.categories[c] ?? c)}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            );
          })()}
          <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-noir/60">{t.derniersAvis}</h3>
          {avis.length ? (
            <ul className="mt-2 grid gap-3">
              {avis.map((a, i) => (
                <li key={i} className="rounded-2xl bg-lavande px-4 py-3">
                  <p className="flex flex-wrap items-center gap-x-2 text-sm">
                    <span className="tracking-wider text-caramel dark:text-caramel-fonce" aria-hidden>
                      {"★".repeat(a.etoiles)}
                      <span className="text-noir/25">{"★".repeat(5 - a.etoiles)}</span>
                    </span>
                    <span className="sr-only">{t.etoilesSur5(a.etoiles)}</span>
                    <span className="text-xs font-semibold uppercase tracking-wide text-violet-fonce">
                      {textesSite.listes.categories[a.categorie] ?? a.categorie}
                    </span>
                    <span className="text-xs text-noir/50">{moisAnnee.format(new Date(a.cree_le))}</span>
                  </p>
                  {a.commentaire && <p className="mt-1 text-noir/85">« {a.commentaire} »</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-noir/60">{t.aucunAvis}</p>
          )}
          <p className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-noir/60">
            <span>🔒 {t.avisAnonymes}</span>
            <Link href="/classement" className="font-semibold text-noir underline underline-offset-4 hover:text-rouge">
              {t.voirClassement}
            </Link>
          </p>
        </Bloc>
      )}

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
