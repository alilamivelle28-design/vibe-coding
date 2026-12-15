"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";

export default function BoutonSupprimer({ id, titre }: { id: string; titre: string }) {
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState(false);
  const router = useRouter();
  const textesSite = useTextes();
  const t = textesSite.supprimerAnnonce;

  async function supprimer() {
    if (!window.confirm(t.confirmer(titre))) return;
    setEnvoi(true);
    const { error } = await createClient().from("annonces").delete().eq("id", id);
    setEnvoi(false);
    setErreur(Boolean(error));
    if (!error) router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={supprimer}
        disabled={envoi}
        className="border border-rouge px-4 py-2 text-sm font-bold uppercase tracking-wide text-rouge hover:bg-rouge hover:text-white disabled:opacity-60"
      >
        {envoi ? t.suppression : textesSite.commun.supprimer}
      </button>
      {erreur && <p role="alert" className="w-full text-sm font-semibold text-rouge">{t.echec}</p>}
    </>
  );
}
