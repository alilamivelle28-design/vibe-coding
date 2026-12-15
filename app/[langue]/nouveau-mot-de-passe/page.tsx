"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { messageErreurAuth } from "@/lib/messages-auth";
import { PASSWORD_MIN_LENGTH, validateNewPassword } from "@/lib/password";
import { useTextes } from "@/lib/i18n/client";
import { traduireErreur } from "@/lib/i18n/textes";

const champ =
  "mt-1 w-full border border-noir bg-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-rouge";

export default function NouveauMotDePasse() {
  const router = useRouter();
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const textesSite = useTextes();
  const t = textesSite.nouveauMotDePasse;

  async function envoyer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const probleme = validateNewPassword(motDePasse, confirmation);
    if (probleme) {
      setErreur(traduireErreur(textesSite, probleme));
      return;
    }
    setEnvoi(true);
    const { error } = await createClient().auth.updateUser({ password: motDePasse });
    setEnvoi(false);
    if (error) {
      setErreur(traduireErreur(textesSite, messageErreurAuth(error)));
      return;
    }
    router.push("/profil");
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-16">
      <form onSubmit={envoyer} noValidate className="border border-noir bg-white p-5">
        <h1 className="font-titres text-2xl uppercase tracking-wide">{t.titre}</h1>
        <label htmlFor="mot-de-passe" className="mt-4 block font-titres uppercase tracking-wide">
          {t.motDePasse}
        </label>
        <input id="mot-de-passe" type="password" autoComplete="new-password" value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)} className={champ} />
        <label htmlFor="confirmation" className="mt-4 block font-titres uppercase tracking-wide">
          {t.confirmation}
        </label>
        <input id="confirmation" type="password" autoComplete="new-password" value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)} className={champ} />
        <p role={erreur ? "alert" : undefined}
          className={`mt-2 text-sm ${erreur ? "font-semibold text-rouge" : "text-noir/70"}`}>
          {erreur ?? t.minimum(PASSWORD_MIN_LENGTH)}
        </p>
        <button type="submit" disabled={envoi}
          className="mt-4 w-full bg-noir px-5 py-3 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60">
          {envoi ? textesSite.commun.enregistrement : textesSite.commun.enregistrer}
        </button>
      </form>
    </main>
  );
}
