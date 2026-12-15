import { Suspense } from "react";
import { notFound } from "next/navigation";
import EnTete from "@/app/components/EnTete";
import FormulaireEvenement from "@/app/components/FormulaireEvenement";
import GestionTaches, { BoutonSupprimerEvenement } from "@/app/components/GestionTaches";
import ReserveAdmins from "@/app/components/ReserveAdmins";
import { COLONNES_EVENEMENT, type Evenement } from "@/lib/evenements";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

// Gérer un événement (administrateurs) : le modifier, et ajouter, fermer ou supprimer ses tâches.
export default async function GererEvenement({ params }: PageProps<"/[langue]/evenements/[id]">) {
  const t = await textes();
  const f = t.filAriane;
  return (
    <>
      <EnTete chemin={[{ texte: f.evenements, href: "/evenements" }, { texte: f.gererEvenement }]} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16">
        <Suspense fallback={<p className="mt-6 text-noir/60">{t.commun.chargement}</p>}>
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
  const t = (await textes()).pages;

  return (
    <>
      <h1 className="font-titres text-5xl uppercase">{t.gererEvenementTitre}</h1>
      {evenement.source === "espub" && (
        <p className="mt-2 rounded-full bg-lavande px-4 py-2 text-center text-sm font-semibold">
          {t.releveEspub}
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
        <h2 className="font-titres text-3xl uppercase">{t.lesTaches}</h2>
        <p className="mt-1 font-manuscrit text-2xl text-rouge">{t.lesTachesAccroche}</p>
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
