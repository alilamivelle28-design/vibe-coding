import { Suspense } from "react";
import Link from "next/link";
import { COLONNES_ANNONCE, type Annonce } from "@/app/components/CarteAnnonce";
import EnTete from "@/app/components/EnTete";
import { ajouterPhotos } from "@/app/components/photosAnnonces";
import VueAnnonces from "@/app/components/VueAnnonces";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

// « Mes favoris » : les annonces où j'ai mis un cœur, la plus récemment likée en premier.
// La base ne renvoie que mes favoris (019_favoris.sql, RLS) ; une annonce supprimée disparaît d'elle-même.
export default async function PageFavoris() {
  const textesSite = await textes();
  const t = textesSite.favoris;
  return (
    <>
      <EnTete chemin={[{ texte: textesSite.filAriane.favoris }]} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <h1 className="font-titres text-5xl uppercase">
          {t.titreMes} <span className="bg-rose px-2">{t.titreFavoris}</span>
        </h1>
        <p className="mt-2 -rotate-1 font-manuscrit text-3xl text-violet-fonce">{t.accroche}</p>
        <Suspense fallback={<p className="mt-8 text-noir/60">{t.chargement}</p>}>
          <ListeFavoris />
        </Suspense>
      </main>
    </>
  );
}

async function ListeFavoris() {
  const { supabase, id: moi } = await exigerConnexion();
  const [{ data, error }, { data: envoyees }] = await Promise.all([
    supabase
      .from("favoris")
      .select(`cree_le, annonces(${COLONNES_ANNONCE})`)
      .order("cree_le", { ascending: false })
      .overrideTypes<{ cree_le: string; annonces: Annonce | null }[], { merge: false }>(),
    supabase.rpc("mes_demandes_envoyees").select("annonce"),
  ]);
  const t = (await textes()).favoris;

  if (error) {
    return (
      <p role="alert" className="mt-8 font-semibold text-rouge">
        {t.erreurChargement}
      </p>
    );
  }

  const brutes = (data ?? []).map((f) => f.annonces).filter((a): a is Annonce => a !== null);
  const annonces = await ajouterPhotos(supabase, brutes);

  if (annonces.length === 0) {
    return (
      <div className="mt-8 rounded-[28px] border border-dashed border-noir/40 p-8 text-center">
        <p className="font-manuscrit text-3xl text-rouge">{t.vide}</p>
        <p className="mt-2 text-noir/70">{t.videTexte}</p>
        <Link
          href="/annonces"
          className="mt-5 inline-flex min-h-11 items-center bg-noir px-5 py-3 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
        >
          {t.voirAnnonces}
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-6 text-sm font-semibold text-noir/60">{t.compte(annonces.length)}</p>
      <VueAnnonces
        annonces={annonces}
        moi={moi}
        progression={null}
        favoris={annonces.map((a) => a.id)}
        sansSwipe
        demandees={((envoyees ?? []) as { annonce: string }[]).map((d) => d.annonce)}
      />
    </>
  );
}
