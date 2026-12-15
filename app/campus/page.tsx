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

// Une photo par campus, tirée de sa page officielle sur espub.org (recadrée en 3:2, sans déformation).
const PHOTOS: Record<Campus, StaticImageData> = { paris, lyon, bordeaux, toulouse, nantes, lille, strasbourg };

// Les 7 campus de l'ESP, avec le nombre d'annonces de chacun et un lien vers son flux filtré.
export default function PageCampus() {
  return (
    <>
      <EnTete />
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
  const { data, error } = await supabase.from("annonces").select("campus").not("campus", "is", null).limit(1000);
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
        {(Object.entries(CAMPUS) as [Campus, string][]).map(([cle, nom]) => {
          const n = compte.get(cle) ?? 0;
          return (
            <li key={cle}>
              <article className="flex h-full flex-col overflow-hidden rounded-[28px] bg-gris">
                <Image
                  src={PHOTOS[cle]}
                  alt={`Le campus de ${nom}`}
                  placeholder="blur"
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="aspect-[3/2] w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="font-titres text-3xl uppercase leading-tight">
                    <span aria-hidden>📍 </span>
                    {nom}
                  </h2>
                  <p className="mt-1 flex-1 text-sm text-noir/70">
                    {error ? " " : n === 0 ? "Pas encore d'annonce" : `${n} annonce${n > 1 ? "s" : ""}`}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <Link
                      href={`/annonces?campus=${cle}`}
                      className="bg-noir px-4 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
                    >
                      Voir les annonces
                    </Link>
                    <a
                      href={lienCampus(cle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold underline underline-offset-4 hover:text-rouge"
                    >
                      Le campus sur espub.org<span className="sr-only"> (nouvel onglet)</span>
                    </a>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </>
  );
}
