import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import EnTete from "@/app/components/EnTete";
import FicheProfil, { chargerProfil } from "@/app/components/FicheProfil";
import { exigerConnexion } from "@/lib/supabase/connexion";

// « Profil » : mon profil public, tel que les autres étudiants connectés le voient.
// Mes infos privées, mes demandes et mes annonces se gèrent dans la page enfant « Modifier le profil ».
export default function Profil() {
  return (
    <>
      <EnTete chemin={[{ texte: "Profil" }]} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-16 pt-4">
        <Suspense fallback={<p className="text-noir/60">Chargement de ton profil…</p>}>
          <MonProfil />
        </Suspense>
      </main>
    </>
  );
}

async function MonProfil() {
  const { supabase, id } = await exigerConnexion();
  const [donnees, { count: enAttente }] = await Promise.all([
    chargerProfil(supabase, id),
    // Seulement mes demandes reçues : la base ne me montre que celles-là (RLS).
    supabase.from("demandes").select("id", { count: "exact", head: true }).eq("statut", "en_attente"),
  ]);
  if (!donnees) notFound();

  return (
    <>
      <p className="mb-4 rounded-full bg-lavande px-4 py-2 text-center text-sm font-semibold">
        C&apos;est ton profil public, tel que les autres étudiants le voient.
        {enAttente ? (
          <>
            {" "}
            <Link href="/profil/modifier#demandes-recues" className="text-rouge underline underline-offset-4">
              {enAttente} demande{enAttente > 1 ? "s" : ""} en attente
            </Link>
          </>
        ) : null}
      </p>
      <FicheProfil donnees={donnees} moi={id} />
    </>
  );
}
