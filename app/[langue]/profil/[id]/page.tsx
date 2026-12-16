import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import EnTete from "@/app/components/EnTete";
import FilAriane from "@/app/components/FilAriane";
import FicheProfil, { chargerProfil } from "@/app/components/FicheProfil";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Le profil public d'un autre étudiant (depuis son prénom sur une annonce). Réservé aux connectés.
// On n'y lit que des données publiques : jamais ses coordonnées (règle d'or n°1, protégée par la RLS).
// On arrive sur le profil d'un étudiant depuis ses annonces : « Accueil › Annonces › Inès ».

export default async function ProfilEtudiant({ params }: PageProps<"/[langue]/profil/[id]">) {
  const t = await textes();
  const f = t.filAriane;
  const CHEMIN = [{ texte: f.annonces, href: "/annonces" }];
  return (
    <>
      <EnTete
        fil={
          <Suspense fallback={<FilAriane etapes={[...CHEMIN, { texte: f.profil }]} />}>
            <FilProfil params={params} />
          </Suspense>
        }
      />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-16 pt-4">
        <div>
          <Suspense fallback={<p className="text-noir/60">{t.pages.chargementProfil}</p>}>
            <ProfilAffiche params={params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

// Le dernier niveau du fil d'Ariane : le prénom (public) de l'étudiant.
async function FilProfil({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await exigerConnexion();
  const { id } = await params;
  const { data } = UUID.test(id)
    ? await supabase.from("profils_publics").select("prenom").eq("id", id).maybeSingle<{ prenom: string }>()
    : { data: null };
  const f = (await textes()).filAriane;
  return <FilAriane etapes={[{ texte: f.annonces, href: "/annonces" }, { texte: data?.prenom ?? f.profil }]} />;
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
