import { Suspense } from "react";
import EnTete from "@/app/components/EnTete";
import FormulaireEvenement from "@/app/components/FormulaireEvenement";
import ReserveAdmins from "@/app/components/ReserveAdmins";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

export default async function NouvelEvenement() {
  const t = await textes();
  const f = t.filAriane;
  return (
    <>
      <EnTete chemin={[{ texte: f.evenements, href: "/evenements" }, { texte: f.ajouterEvenement }]} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16">
        <h1 className="font-titres text-5xl uppercase">{t.pages.ajouterEvenementTitre}</h1>
        <p className="mt-2 font-manuscrit text-3xl text-rouge">{t.pages.ajouterEvenementAccroche}</p>
        <div className="mt-6">
          <Suspense fallback={<p className="text-noir/60">{t.commun.chargement}</p>}>
            <FormulaireAdmin />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function FormulaireAdmin() {
  const { supabase } = await exigerConnexion();
  // Simple confort d'affichage : la base refuse de toute façon un événement créé par un non-administrateur.
  const { data: admin } = await supabase.rpc("est_admin");
  if (admin !== true) return <ReserveAdmins />;
  return <FormulaireEvenement />;
}
