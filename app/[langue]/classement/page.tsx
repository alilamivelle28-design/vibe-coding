import { Suspense } from "react";
import Link from "next/link";
import Avatar from "@/app/components/Avatar";
import EnTete from "@/app/components/EnTete";
import { CAMPUS, estCampus } from "@/lib/annonces";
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

function lien(critere: CritereClassement, campus: string | null) {
  const params = new URLSearchParams({ critere });
  if (campus) params.set("campus", campus);
  return `/classement?${params}`;
}

async function Classement({ searchParams }: { searchParams: Filtres }) {
  const { supabase, id: moi } = await exigerConnexion();
  const filtres = await searchParams;
  const critere: CritereClassement = estCritere(filtres.critere) ? filtres.critere : "notes";
  const campus = estCampus(filtres.campus) ? filtres.campus : null;
  const textesSite = await textes();
  const t = textesSite.classement;

  const { data, error } = await supabase.rpc("classement", { critere, campus_choisi: campus });
  const lignes = (data ?? []) as LigneClassement[];

  // Les photos sont dans un espace privé : liens temporaires (1 h), tous d'un coup.
  const chemins = [...new Set(lignes.map((l) => l.photo).filter((c): c is string => !!c))];
  const liens = new Map<string, string>();
  if (chemins.length) {
    const { data: signes } = await supabase.storage.from("photos").createSignedUrls(chemins, 3600);
    for (const l of signes ?? []) if (l.path && l.signedUrl) liens.set(l.path, l.signedUrl);
  }

  const onglet = (actif: boolean) =>
    `flex-1 px-3 py-2.5 text-center font-titres text-base uppercase sm:px-4 sm:text-lg tracking-wide ${focus} ${actif ? "bg-noir text-white" : "bg-white hover:bg-lavande"}`;
  const pastille = (actif: boolean) =>
    `inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${focus} ${actif ? "bg-violet-fonce text-white" : "bg-white hover:bg-lavande"}`;

  return (
    <>
      <nav aria-label={t.criteres} className="mt-6 flex overflow-hidden rounded-full border-2 border-noir">
        <Link href={lien("notes", campus)} aria-current={critere === "notes" ? "page" : undefined} className={onglet(critere === "notes")}>
          ★ {t.mieuxNotes}
        </Link>
        <Link
          href={lien("missions", campus)}
          aria-current={critere === "missions" ? "page" : undefined}
          className={onglet(critere === "missions")}
        >
          ✓ {t.plusMissions}
        </Link>
      </nav>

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
