import { Suspense } from "react";
import Link from "next/link";
import EnTete from "@/app/components/EnTete";
import FormulaireEvenement from "@/app/components/FormulaireEvenement";
import ReserveAdmins from "@/app/components/ReserveAdmins";
import { exigerConnexion } from "@/lib/supabase/connexion";

export default function NouvelEvenement() {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16">
        <Link href="/evenements" className="text-sm font-semibold underline underline-offset-4 hover:text-rouge">
          ← Retour aux événements
        </Link>
        <h1 className="mt-3 font-titres text-5xl uppercase">Ajouter un événement</h1>
        <p className="mt-2 font-manuscrit text-3xl text-rouge">puis ajoute les tâches où les étudiants peuvent aider.</p>
        <div className="mt-6">
          <Suspense fallback={<p className="text-noir/60">Chargement…</p>}>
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
