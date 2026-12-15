import { Suspense } from "react";
import Link from "next/link";
import CarteEvenement from "@/app/components/CarteEvenement";
import EnTete from "@/app/components/EnTete";
import { CAMPUS, estCampus } from "@/lib/annonces";
import { aujourdhuiParis, COLONNES_EVENEMENT, estAVenir, type Evenement } from "@/lib/evenements";
import { exigerConnexion } from "@/lib/supabase/connexion";

type Filtres = Promise<{ [cle: string]: string | string[] | undefined }>;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";

// Les événements à venir de l'école. Tout le monde les lit ; seuls les administrateurs les gèrent.
// Les tâches d'un événement sont aussi publiées dans le flux d'annonces.
export default function PageEvenements({ searchParams }: { searchParams: Filtres }) {
  return (
    <>
      <EnTete chemin={[{ texte: "Événements" }]} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <h1 className="font-titres text-5xl uppercase">
          Les <span className="bg-violet px-2">événements</span>
        </h1>
        <p className="mt-2 -rotate-1 font-manuscrit text-3xl text-rouge">ce qui se passe bientôt à l&apos;ESP.</p>
        <Suspense fallback={<p className="mt-8 text-noir/60">Chargement des événements…</p>}>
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
  // Filtre par campus : les événements « tous les campus » restent visibles partout.
  const evenements = (data ?? []).filter(
    (e) => estAVenir(e, aujourdhui) && (!campus || !e.campus || e.campus === campus),
  );

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filtrer par campus" className="-mx-5 overflow-x-auto px-5">
          <ul className="flex gap-2 whitespace-nowrap text-sm font-semibold">
            {[["", "Tous"], ...Object.entries(CAMPUS)].map(([cle, nom]) => (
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
            <span aria-hidden>+</span> Ajouter un événement
          </Link>
        )}
      </div>

      {estAdmin && (
        <p className="mt-4 rounded-full bg-lavande px-4 py-2 text-center text-sm font-semibold">
          Tu es administrateur : chaque tâche que tu ajoutes est publiée dans les annonces, à ton nom.
        </p>
      )}

      {error ? (
        <p role="alert" className="mt-8 font-semibold text-rouge">
          Les événements n&apos;ont pas pu être chargés. Recharge la page dans un instant.
        </p>
      ) : evenements.length === 0 ? (
        <div className="mt-8 rounded-[28px] border border-dashed border-noir/40 p-8 text-center">
          <p className="font-manuscrit text-3xl text-rouge">
            {campus ? "rien de prévu sur ce campus pour l'instant." : "aucun événement à venir pour l'instant."}
          </p>
        </div>
      ) : (
        <ul className="mt-8 grid items-start gap-5 md:grid-cols-2">
          {evenements.map((e, i) => (
            <li key={e.id}>
              <CarteEvenement evenement={e} rang={i} admin={estAdmin} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
