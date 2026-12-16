import { Suspense } from "react";
import Link from "next/link";
import CarteEvenement from "@/app/components/CarteEvenement";
import EnTete from "@/app/components/EnTete";
import { CAMPUS, estCampus } from "@/lib/annonces";
import { aujourdhuiParis, COLONNES_EVENEMENT, estAVenir, type Evenement } from "@/lib/evenements";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

type Filtres = Promise<{ [cle: string]: string | string[] | undefined }>;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";

// Les événements à venir de l'école. Tout le monde les lit ; seuls les administrateurs les gèrent.
// Les tâches d'un événement sont aussi publiées dans le flux d'annonces.
export default async function PageEvenements({ searchParams }: { searchParams: Filtres }) {
  const textesSite = await textes();
  const f = textesSite.filAriane;
  const t = textesSite.evenements;
  return (
    <>
      <EnTete chemin={[{ texte: f.evenements }]} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <h1 className="font-titres text-5xl uppercase">
          {t.titreLes} <span className="bg-violet px-2">{t.titreEvenements}</span>
        </h1>
        <p className="mt-2 -rotate-1 font-manuscrit text-3xl text-rouge">{t.accroche}</p>
        <Suspense fallback={<p className="mt-8 text-noir/60">{t.chargement}</p>}>
          <ListeEvenements searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function ListeEvenements({ searchParams }: { searchParams: Filtres }) {
  const { supabase } = await exigerConnexion();
  const parametres = await searchParams;
  const campus = estCampus(parametres.campus) ? parametres.campus : "";
  const aujourdhui = aujourdhuiParis();

  const [{ data, error }, { data: admin }] = await Promise.all([
    supabase
      .from("evenements")
      .select(COLONNES_EVENEMENT)
      // Les événements dont le dernier jour n'est pas passé (affiné juste après).
      .or(`debut.gte.${aujourdhui},fin.gte.${aujourdhui}`)
      .order("debut")
      .limit(200)
      .overrideTypes<Evenement[], { merge: false }>(),
    supabase.rpc("est_admin"),
  ]);
  const estAdmin = admin === true;
  const textesSite = await textes();
  const t = textesSite.evenements;
  // Filtre par campus : les événements « tous les campus » restent visibles partout.
  const evenements = (data ?? []).filter(
    (e) => estAVenir(e, aujourdhui) && (!campus || !e.campus || e.campus === campus),
  );

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={t.filtrerCampus} className="-mx-5 overflow-x-auto px-5">
          <ul className="flex gap-2 whitespace-nowrap text-sm font-semibold">
            {[["", t.tous], ...Object.entries(CAMPUS)].map(([cle, nom]) => (
              <li key={cle}>
                <Link
                  href={cle ? `/evenements?campus=${cle}` : "/evenements"}
                  aria-current={campus === cle ? "page" : undefined}
                  className={`inline-block rounded-full border border-noir px-3 py-1.5 ${
                    campus === cle ? "bg-noir text-white" : "bg-white hover:bg-gris"
                  } ${focus}`}
                >
                  {nom}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {estAdmin && (
          <Link
            href="/evenements/nouveau"
            className={`inline-flex items-center gap-1 bg-violet px-4 py-2.5 font-titres text-lg uppercase tracking-wide hover:bg-violet-fonce dark:hover:bg-violet dark:hover:brightness-125 ${focus}`}
          >
            <span aria-hidden>+</span> {t.ajouter}
          </Link>
        )}
      </div>

      {estAdmin && (
        <p className="mt-4 rounded-full bg-lavande px-4 py-2 text-center text-sm font-semibold">
          {t.tuEsAdmin}
        </p>
      )}

      {error ? (
        <p role="alert" className="mt-8 font-semibold text-rouge">
          {t.erreur}
        </p>
      ) : evenements.length === 0 ? (
        <div className="mt-8 rounded-[28px] border border-dashed border-noir/40 p-8 text-center">
          <p className="font-manuscrit text-3xl text-rouge">
            {campus ? t.rienCampus : t.aucun}
          </p>
        </div>
      ) : (
        // Sans vides entre les cartes (hauteurs différentes) : sur ordinateur, deux colonnes qui s'empilent
        // chacune de leur côté (1re, 3e, 5e… à gauche ; 2e, 4e… à droite, pour lire de gauche à droite).
        // On les écrit donc dans cet ordre ; sur téléphone (une colonne), `order` remet l'ordre des dates.
        <ul className="mt-8 flex flex-col gap-5 md:block md:columns-2 md:gap-5">
          {[...evenements.entries()]
            .sort(([a], [b]) => (a % 2) - (b % 2) || a - b)
            .map(([i, e]) => (
              <li
                key={e.id}
                style={{ order: i }}
                className={`md:mb-5 md:break-inside-avoid ${i === 1 ? "md:break-before-column" : ""}`}
              >
                <CarteEvenement evenement={e} rang={i} admin={estAdmin} t={textesSite} />
              </li>
            ))}
        </ul>
      )}
    </>
  );
}
