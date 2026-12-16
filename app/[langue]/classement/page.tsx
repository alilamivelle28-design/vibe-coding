import { Suspense } from "react";
import Link from "next/link";
import Avatar from "@/app/components/Avatar";
import EnTete from "@/app/components/EnTete";
import { chargerTopCampus } from "@/app/components/topCampus";
import { CAMPUS, estCampus, type Campus } from "@/lib/annonces";
import { estCritere, formaterMoyenne, NOTES_MIN_CLASSEMENT, type CritereClassement, type LigneClassement } from "@/lib/notes";
import { estAccessoire, estPersonnage } from "@/lib/profil";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

type Filtres = Promise<{ [cle: string]: string | string[] | undefined }>;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";
const PODIUM = ["🥇", "🥈", "🥉"];

// Les classements (top 10) : les mieux notés (au moins 3 notes) et le plus de missions remplies,
// pour tous les campus ou un seul (le campus du profil). Calculés par la base (016_notes.sql).
export default async function PageClassement({ searchParams }: { searchParams: Filtres }) {
  const textesSite = await textes();
  const t = textesSite.classement;
  return (
    <>
      <EnTete chemin={[{ texte: textesSite.filAriane.classement }]} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-16">
        <h1 className="font-titres text-5xl uppercase">
          {t.titreLe} <span className="bg-jaune px-2">{t.titreClassement}</span>
        </h1>
        <p className="mt-2 -rotate-1 font-manuscrit text-3xl text-violet-fonce">{t.accroche}</p>
        <Suspense fallback={<p className="mt-8 text-noir/60">{t.chargement}</p>}>
          <Classement searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

// L'onglet « Campus » classe les campus eux-mêmes (pas de filtre par campus).
type Onglet = CritereClassement | "campus";

function lien(critere: Onglet, campus: string | null) {
  const params = new URLSearchParams({ critere });
  if (campus) params.set("campus", campus);
  return `/classement?${params}`;
}

async function Classement({ searchParams }: { searchParams: Filtres }) {
  const { supabase, id: moi } = await exigerConnexion();
  const filtres = await searchParams;
  const onglet: Onglet = filtres.critere === "campus" ? "campus" : estCritere(filtres.critere) ? filtres.critere : "notes";
  const critere: CritereClassement = onglet === "campus" ? "notes" : onglet;
  const campus = estCampus(filtres.campus) ? filtres.campus : null;
  const textesSite = await textes();
  const t = textesSite.classement;

  const onglet_ = (actif: boolean) =>
    `flex-1 px-3 py-2.5 text-center font-titres text-base uppercase tracking-wide sm:px-4 sm:text-lg ${focus} ${actif ? "bg-noir text-white" : "bg-white hover:bg-lavande"}`;
  const navOnglets = (
    <nav aria-label={t.criteres} className="mt-6 flex overflow-hidden rounded-full border-2 border-noir">
      <Link href={lien("notes", campus)} aria-current={onglet === "notes" ? "page" : undefined} className={onglet_(onglet === "notes")}>
        ★ {t.mieuxNotes}
      </Link>
      <Link href={lien("missions", campus)} aria-current={onglet === "missions" ? "page" : undefined} className={`border-x-2 border-noir ${onglet_(onglet === "missions")}`}>
        ✓ {t.plusMissions}
      </Link>
      <Link href={lien("campus", null)} aria-current={onglet === "campus" ? "page" : undefined} className={onglet_(onglet === "campus")}>
        📍 {t.ongletCampus}
      </Link>
    </nav>
  );
  if (onglet === "campus") return <ClassementCampus nav={navOnglets} moi={moi} />;

  const { data, error } = await supabase.rpc("classement", { critere, campus_choisi: campus });
  const lignes = (data ?? []) as LigneClassement[];

  // Les photos sont dans un espace privé : liens temporaires (1 h), tous d'un coup.
  const chemins = [...new Set(lignes.map((l) => l.photo).filter((c): c is string => !!c))];
  const liens = new Map<string, string>();
  if (chemins.length) {
    const { data: signes } = await supabase.storage.from("photos").createSignedUrls(chemins, 3600);
    for (const l of signes ?? []) if (l.path && l.signedUrl) liens.set(l.path, l.signedUrl);
  }

  const pastille = (actif: boolean) =>
    `inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${focus} ${actif ? "bg-violet-fonce text-white" : "bg-white hover:bg-lavande"}`;

  return (
    <>
      {navOnglets}

      <nav aria-label={t.campus} className="-mx-5 mt-4 overflow-x-auto px-5">
        <ul className="flex gap-2 pb-1">
          <li>
            <Link href={lien(critere, null)} aria-current={!campus ? "page" : undefined} className={pastille(!campus)}>
              {textesSite.commun.tousLesCampus}
            </Link>
          </li>
          {Object.entries(CAMPUS).map(([cle, nom]) => (
            <li key={cle}>
              <Link href={lien(critere, cle)} aria-current={campus === cle ? "page" : undefined} className={pastille(campus === cle)}>
                {nom}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <p className="mt-3 text-sm text-noir/60">
        {critere === "notes" ? t.regleNotes(NOTES_MIN_CLASSEMENT) : t.regleMissions}
      </p>

      {error ? (
        <p role="alert" className="mt-6 font-semibold text-rouge">
          {t.erreur}
        </p>
      ) : lignes.length === 0 ? (
        <div className="mt-6 rounded-[28px] bg-white p-6">
          <p className="font-manuscrit text-3xl text-rouge">{t.vide}</p>
          <p className="mt-2 text-noir/70">{t.videTexte}</p>
        </div>
      ) : (
        <ol className="mt-6 grid gap-3">
          {lignes.map((l) => {
            const estMoi = l.id === moi;
            return (
              <li key={l.id}>
                <Link
                  href={estMoi ? "/profil" : `/profil/${l.id}`}
                  className={`flex items-center gap-4 rounded-[20px] px-4 py-3 hover:ring-2 hover:ring-violet-fonce ${focus} ${estMoi ? "bg-lavande ring-2 ring-violet-fonce" : "bg-white"} ${l.rang === 1 ? "sm:py-4" : ""}`}
                >
                  <span className="grid w-10 shrink-0 place-items-center font-titres text-2xl">
                    {l.rang <= 3 ? (
                      <>
                        <span aria-hidden className="text-3xl">{PODIUM[l.rang - 1]}</span>
                        <span className="sr-only">{l.rang === 1 ? t.premier : t.rang(l.rang)}</span>
                      </>
                    ) : (
                      t.rang(l.rang)
                    )}
                  </span>
                  <Avatar
                    prenom={l.prenom}
                    photo={l.photo ? (liens.get(l.photo) ?? null) : null}
                    personnage={estPersonnage(l.personnage) ? l.personnage : null}
                    accessoire={estAccessoire(l.accessoire) ? l.accessoire : null}
                    className="size-12 text-lg"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {l.prenom}
                      {estMoi && <span className="font-normal text-noir/60"> ({t.toi})</span>}
                    </span>
                    {l.campus && (
                      <span className="text-xs text-noir/60">📍 {CAMPUS[l.campus as keyof typeof CAMPUS] ?? l.campus}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-right">
                    {critere === "notes" ? (
                      <>
                        <span className="block font-titres text-2xl leading-none">
                          <span aria-hidden className="text-caramel dark:text-caramel-fonce">★ </span>
                          {formaterMoyenne(l.moyenne, textesSite.locale)}
                        </span>
                        <span className="text-xs text-noir/60">{t.nAvis(l.nb_notes)}</span>
                      </>
                    ) : (
                      <>
                        <span className="block font-titres text-2xl leading-none">{t.nMissions(l.nb_missions)}</span>
                        {l.nb_notes > 0 && (
                          <span className="text-xs text-noir/60">
                            ★ {formaterMoyenne(l.moyenne, textesSite.locale)} · {t.nAvis(l.nb_notes)}
                          </span>
                        )}
                      </>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

// L'onglet « Campus » : tous les campus, classés par missions remplies, avec leur star et leurs 3 premiers.
async function ClassementCampus({ nav, moi }: { nav: React.ReactNode; moi: string }) {
  const { supabase } = await exigerConnexion();
  const { top, etudiants, erreur, lienPhoto } = await chargerTopCampus(supabase);
  const textesSite = await textes();
  const t = textesSite.classement;
  const classes = new Set(top.map((c) => c.campus));
  const sansMission = (Object.keys(CAMPUS) as Campus[]).filter((c) => !classes.has(c));
  const lienProfil = (id: string) => (id === moi ? "/profil" : `/profil/${id}`);

  return (
    <>
      {nav}
      <p className="mt-3 text-sm text-noir/60">{t.regleCampus}</p>
      {erreur && !top.length ? (
        <p role="alert" className="mt-6 font-semibold text-rouge">
          {t.erreur}
        </p>
      ) : (
        <ol className="mt-6 grid gap-4">
          {top.map((c, i) => {
            const nom = CAMPUS[c.campus];
            const premiers = (etudiants.get(c.campus) ?? []).slice(0, 3);
            return (
              <li key={c.campus}>
                <article className={`overflow-hidden rounded-[24px] ${i === 0 ? "bg-white ring-2 ring-violet-fonce" : "bg-white"}`}>
                  <div className="flex items-center gap-4 px-4 py-3">
                    <span className="grid w-10 shrink-0 place-items-center font-titres text-2xl">
                      {i < 3 ? <span aria-hidden className="text-3xl">{PODIUM[i]}</span> : t.rang(i + 1)}
                      {i < 3 && <span className="sr-only">{i === 0 ? t.premier : t.rang(i + 1)}</span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-titres text-3xl uppercase leading-none">{nom}</span>
                      <span className="text-sm text-noir/70">
                        {t.nMissions(c.missions)}
                        {c.moyenne !== null && ` · ★ ${formaterMoyenne(c.moyenne, textesSite.locale)} · ${t.nAvis(c.nbNotes)}`}
                      </span>
                    </span>
                    <Link
                      href={lien("notes", c.campus)}
                      className={`hidden shrink-0 text-sm font-semibold underline underline-offset-4 hover:text-rouge sm:inline ${focus}`}
                    >
                      {t.voirCampus(nom)}
                    </Link>
                  </div>
                  <ul className="grid gap-px border-t-2 border-noir/10 bg-noir/10 sm:grid-cols-3">
                    {premiers.map((l) => {
                      const star = l.id === c.meilleur.id;
                      return (
                        <li key={l.id} className={star ? "bg-jaune/40" : "bg-white"}>
                          <Link href={lienProfil(l.id)} className={`flex items-center gap-3 px-4 py-3 hover:bg-lavande ${focus}`}>
                            <Avatar
                              prenom={l.prenom}
                              photo={lienPhoto(l.photo)}
                              personnage={estPersonnage(l.personnage) ? l.personnage : null}
                              accessoire={estAccessoire(l.accessoire) ? l.accessoire : null}
                              className="size-11 text-lg"
                            />
                            <span className="min-w-0">
                              {star && <span className="block text-[11px] font-semibold uppercase tracking-wide text-violet-fonce">⭐ {t.starDuCampus}</span>}
                              <span className="block truncate font-semibold">
                                {l.prenom}
                                {l.id === moi && <span className="font-normal text-noir/60"> ({t.toi})</span>}
                              </span>
                              <span className="block text-xs text-noir/70">
                                {t.nMissions(l.nb_missions)}
                                {l.nb_notes > 0 && ` · ★ ${formaterMoyenne(l.moyenne, textesSite.locale)}`}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  <Link
                    href={lien("notes", c.campus)}
                    className={`block border-t-2 border-noir/10 px-4 py-2 text-center text-sm font-semibold hover:text-rouge sm:hidden ${focus}`}
                  >
                    {t.voirCampus(nom)} →
                  </Link>
                </article>
              </li>
            );
          })}
          {sansMission.map((c) => (
            <li key={c} className="flex items-center gap-4 rounded-[20px] bg-white/60 px-4 py-3 text-noir/60">
              <span className="w-10 shrink-0 text-center" aria-hidden>
                –
              </span>
              <span className="font-titres text-2xl uppercase text-noir/70">{CAMPUS[c]}</span>
              <span className="text-sm">{t.sansMission}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
