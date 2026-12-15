import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import EnTete from "@/app/components/EnTete";
import FormulaireEvenement from "@/app/components/FormulaireEvenement";
import GestionTaches, { BoutonSupprimerEvenement } from "@/app/components/GestionTaches";
import ReserveAdmins from "@/app/components/ReserveAdmins";
import { COLONNES_EVENEMENT, type Evenement } from "@/lib/evenements";
import { exigerConnexion } from "@/lib/supabase/connexion";

// Gérer un événement (administrateurs) : le modifier, et ajouter, fermer ou supprimer ses tâches.
export default function GererEvenement({ params }: PageProps<"/evenements/[id]">) {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16">
        <Link href="/evenements" className="text-sm font-semibold underline underline-offset-4 hover:text-rouge">
          ← Retour aux événements
        </Link>
        <Suspense fallback={<p className="mt-6 text-noir/60">Chargement…</p>}>
          <Contenu params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function Contenu({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await exigerConnexion();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: evenement }, { data: admin }] = await Promise.all([
    supabase.from("evenements").select(COLONNES_EVENEMENT).eq("id", id).maybeSingle<Evenement>(),
    supabase.rpc("est_admin"),
  ]);
  if (!evenement) notFound();
  if (admin !== true) {
    return (
      <div className="mt-6">
        <ReserveAdmins />
      </div>
    );
  }
  const taches = [...(evenement.taches_evenement ?? [])].sort((a, b) => a.titre.localeCompare(b.titre, "fr"));

  return (
    <>
      <h1 className="mt-3 font-titres text-5xl uppercase">Gérer l&apos;événement</h1>
      {evenement.source === "espub" && (
        <p className="mt-2 rounded-full bg-lavande px-4 py-2 text-center text-sm font-semibold">
          Relevé sur espub.org : vérifie les informations avant la démo.
        </p>
      )}
      <div className="mt-6">
        <FormulaireEvenement
          id={evenement.id}
          initiale={{
            titre: evenement.titre,
            description: evenement.description,
            debut: evenement.debut,
            fin: evenement.fin ?? "",
            horaires: evenement.horaires ?? "",
            lieu: evenement.lieu ?? "",
            campus: evenement.campus ?? "",
            lien: evenement.lien ?? "",
          }}
        />
      </div>

      <section id="taches" className="mt-10 scroll-mt-6 rounded-[28px] bg-lavande p-6">
        <h2 className="font-titres text-3xl uppercase">Les tâches</h2>
        <p className="mt-1 font-manuscrit text-2xl text-rouge">publiées aussi dans les annonces.</p>
        <div className="mt-4">
          <GestionTaches evenement={evenement.id} taches={taches} />
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <BoutonSupprimerEvenement id={evenement.id} titre={evenement.titre} />
      </div>
    </>
  );
}
