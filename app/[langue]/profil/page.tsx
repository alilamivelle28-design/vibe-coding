import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import EnTete from "@/app/components/EnTete";
import FicheProfil, { chargerProfil } from "@/app/components/FicheProfil";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

// « Profil » : mon profil public, tel que les autres étudiants connectés le voient.
// Mes infos privées, mes demandes et mes annonces se gèrent dans la page enfant « Modifier le profil ».
export default async function Profil() {
  const t = await textes();
  const f = t.filAriane;
  return (
    <>
      <EnTete chemin={[{ texte: f.profil }]} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-16 pt-4">
        <Suspense fallback={<p className="text-noir/60">{t.pages.chargementTonProfil}</p>}>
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
  const t = (await textes()).pages;

  return (
    <>
      <p className="mb-4 rounded-full bg-lavande px-4 py-2 text-center text-sm font-semibold">
        {t.tonProfilPublic}
        {enAttente ? (
          <>
            {" "}
            <Link href="/profil/modifier#demandes-recues" className="text-rouge underline underline-offset-4">
              {t.demandesEnAttente(enAttente)}
            </Link>
          </>
        ) : null}
      </p>
      <FicheProfil donnees={donnees} moi={id} />
    </>
  );
}
