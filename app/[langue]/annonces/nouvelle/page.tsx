import { Suspense } from "react";
import EnTete from "@/app/components/EnTete";
import FormulaireAnnonce from "@/app/components/FormulaireAnnonce";
import { estTypeAnnonce, nettoyerRecherche } from "@/lib/annonces";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

type Parametres = Promise<{ [cle: string]: string | string[] | undefined }>;

export default async function NouvelleAnnonce({ searchParams }: { searchParams: Parametres }) {
  const t = await textes();
  const f = t.filAriane;
  return (
    <>
      <EnTete chemin={[{ texte: f.annonces, href: "/annonces" }, { texte: f.publierAnnonce }]} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16">
        <h1 className="font-titres text-5xl uppercase">{t.pages.publierAnnonceTitre}</h1>
        <p className="mt-2 font-manuscrit text-3xl text-rouge">{t.pages.publierAnnonceAccroche}</p>
        <div className="mt-6">
          <Suspense fallback={<p className="text-noir/60">{t.commun.chargement}</p>}>
            <FormulaireConnecte searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

// ?type=cherche&phrase=… : arrivée depuis « Publie ta demande en 30 s avec l'IA » (recherche sans résultat).
async function FormulaireConnecte({ searchParams }: { searchParams: Parametres }) {
  await exigerConnexion();
  const { type, phrase } = await searchParams;
  return (
    <FormulaireAnnonce
      typeInitial={estTypeAnnonce(type) ? type : undefined}
      phraseInitiale={nettoyerRecherche(phrase)}
    />
  );
}
