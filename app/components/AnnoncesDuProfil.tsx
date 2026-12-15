"use client";

import { useState } from "react";
import { LigneAnnonce, type Annonce } from "./CarteAnnonce";
import FenetreDemande from "./FenetreDemande";

// Les annonces d'une personne, sur son profil public. Depuis le profil d'un autre, on peut demander le contact.
export default function AnnoncesDuProfil({
  annonces,
  moi,
  demandees,
}: {
  annonces: Annonce[];
  moi: string;
  demandees: string[];
}) {
  const [envoyees, setEnvoyees] = useState<string[]>([]);
  const [enDemande, setEnDemande] = useState<Annonce | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const dejaDemandee = (id: string) => demandees.includes(id) || envoyees.includes(id);

  function fermer(envoyee: boolean) {
    if (enDemande && envoyee) {
      setEnvoyees((actuelles) => [...actuelles, enDemande.id]);
      setMessage(`Demande envoyée à ${enDemande.profils_publics?.prenom ?? "l'auteur"} ✓`);
    }
    setEnDemande(null);
  }

  return (
    <>
      {message && (
        <p role="status" className="mt-4 border border-noir bg-white px-4 py-3 text-center text-sm font-semibold">
          {message}
        </p>
      )}
      <ul className="mt-4 flex flex-col gap-4">
        {annonces.map((annonce) => (
          <li key={annonce.id}>
            <LigneAnnonce annonce={annonce} sansAuteur>
              {annonce.auteur === moi ? (
                <p className="text-sm font-semibold text-noir/60 sm:text-center">C&apos;est ton annonce</p>
              ) : dejaDemandee(annonce.id) ? (
                <p className="text-sm font-semibold sm:text-center">Demande envoyée ✓</p>
              ) : (
                <button
                  type="button"
                  onClick={() => setEnDemande(annonce)}
                  className="w-full bg-noir px-4 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge"
                >
                  Demander le contact
                </button>
              )}
            </LigneAnnonce>
          </li>
        ))}
      </ul>
      <FenetreDemande annonce={enDemande} fermer={fermer} />
    </>
  );
}
