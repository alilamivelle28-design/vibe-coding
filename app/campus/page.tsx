import { Suspense } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import EnTete from "@/app/components/EnTete";
import { CAMPUS, lienCampus, type Campus } from "@/lib/annonces";
import { exigerConnexion } from "@/lib/supabase/connexion";
import bordeaux from "@/public/campus/bordeaux.jpg";
import lille from "@/public/campus/lille.jpg";
import lyon from "@/public/campus/lyon.jpg";
import nantes from "@/public/campus/nantes.jpg";
import paris from "@/public/campus/paris.jpg";
import strasbourg from "@/public/campus/strasbourg.jpg";
import toulouse from "@/public/campus/toulouse.jpg";

// Les cartes des campus alternent des fonds clairs de la palette ESP.
const FONDS_CAMPUS = ["bg-lavande", "bg-rose", "bg-jaune/40", "bg-gris"];

// Une photo par campus, tirée de sa page officielle sur espub.org (recadrée, sans déformation).
const PHOTOS: Record<Campus, StaticImageData> = { paris, lyon, bordeaux, toulouse, nantes, lille, strasbourg };

// Les 7 campus de l'ESP, avec le nombre d'annonces de chacun et un lien vers son flux filtré.
export default function PageCampus() {
  return (
    <>
      <EnTete chemin={[{ texte: "Campus" }]} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <h1 className="font-titres text-5xl uppercase">Les campus</h1>
        <p className="mt-2 font-manuscrit text-3xl text-rouge">7 campus, une seule entraide.</p>
        <Suspense fallback={<p className="mt-8 text-noir/60">Chargement des campus…</p>}>
          <ListeCampus />
        </Suspense>
      </main>
    </>
  );
}

async function ListeCampus() {
  const { supabase } = await exigerConnexion();
  // Seule la colonne campus est lue : aucune coordonnée, aucun texte d'annonce.
  const { data, error } = await supabase.from("annonces").select("campus").not("campus", "is", null).eq("cloturee", false).limit(1000);
  const compte = new Map<string, number>();
  for (const { campus } of (data ?? []) as { campus: string }[]) compte.set(campus, (compte.get(campus) ?? 0) + 1);

  return (
    <>
      {error && (
        <p role="alert" className="mt-6 font-semibold text-rouge">
          Le nombre d&apos;annonces n&apos;a pas pu être chargé. La liste des campus reste disponible.
        </p>
      )}
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.entries(CAMPUS) as [Campus, string][]).map(([cle, nom], i) => {
          const n = compte.get(cle) ?? 0;
          return (
            <li key={cle}>
              <article className={`flex h-full flex-col overflow-hidden rounded-[20px] ${FONDS_CAMPUS[i % FONDS_CAMPUS.length]}`}>
                {/* La ville est écrite sur la photo : la carte reste basse. */}
                <Link
                  href={`/annonces?campus=${cle}`}
                  aria-label={`Voir les annonces du campus de ${nom}`}
                  className="group relative block aspect-[2/1] overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-rouge"
                >
                  <Image
                    src={PHOTOS[cle]}
                    alt={`Le campus de ${nom}`}
                    placeholder="blur"
                    fill
                    sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-encre/75 via-encre/10 to-transparent" />
                  <h2 className="absolute bottom-3 left-4 right-4 font-titres text-3xl uppercase leading-none text-blanc drop-shadow">
                    {nom}
                  </h2>
                </Link>
                <div className="flex flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                  <p className="text-sm text-noir/70">
                    {error ? "\u00a0" : n === 0 ? "Pas encore d'annonce" : `${n} annonce${n > 1 ? "s" : ""}`}
                    {" · "}
                    <a
                      href={lienCampus(cle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold underline underline-offset-4 hover:text-rouge"
                    >
                      espub.org<span className="sr-only"> : le campus sur le site de l&apos;école (nouvel onglet)</span>
                    </a>
                  </p>
                  <Link
                    href={`/annonces?campus=${cle}`}
                    className="bg-noir px-3 py-1.5 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
                  >
                    Voir les annonces
                  </Link>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </>
  );
}
