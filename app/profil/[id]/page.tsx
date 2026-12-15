import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import EnTete from "@/app/components/EnTete";
import FicheProfil, { chargerProfil } from "@/app/components/FicheProfil";
import { exigerConnexion } from "@/lib/supabase/connexion";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Le profil public d'un autre étudiant (depuis son prénom sur une annonce). Réservé aux connectés.
// On n'y lit que des données publiques : jamais ses coordonnées (règle d'or n°1, protégée par la RLS).
export default function ProfilEtudiant({ params }: PageProps<"/profil/[id]">) {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-16 pt-4">
        <Link href="/annonces" className="text-sm font-semibold underline underline-offset-4 hover:text-rouge">
          ← Les annonces
        </Link>
        <div className="mt-4">
          <Suspense fallback={<p className="text-noir/60">Chargement du profil…</p>}>
            <ProfilAffiche params={params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function ProfilAffiche({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, id: moi } = await exigerConnexion();
  const { id } = await params;
  if (id === moi) redirect("/profil");
  if (!UUID.test(id)) notFound();

  const [donnees, { data: envoyees }] = await Promise.all([
    chargerProfil(supabase, id),
    supabase.rpc("mes_demandes_envoyees").select("annonce"),
  ]);
  if (!donnees) notFound();

  return (
    <FicheProfil
      donnees={donnees}
      moi={moi}
      demandees={((envoyees ?? []) as { annonce: string }[]).map((d) => d.annonce)}
    />
  );
}
