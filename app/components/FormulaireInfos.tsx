"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ADRESSE_MAX,
  type InfosPrivees,
  MESSAGE_NOM_PRIS,
  NOM_MAX,
  NOM_UTILISATEUR_MAX,
  normaliserNomUtilisateur,
  validerInfosPrivees,
  validerNomUtilisateur,
} from "@/lib/inscription";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";
import { traduireErreur } from "@/lib/i18n/textes";

const champ =
  "mt-1 w-full border border-noir bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-rouge";
const etiquette = "block text-xs font-semibold uppercase tracking-wide text-noir/60";

type Champs = InfosPrivees & { nomUtilisateur: string };

// « Mes informations » : nom d'utilisateur (public) et coordonnées confidentielles, toutes facultatives.
// Le prénom et l'e-mail sont seulement affichés. La base vérifie que c'est bien MA ligne (RLS de 001).
export default function FormulaireInfos({
  id,
  prenom,
  email,
  initial,
}: {
  id: string;
  prenom: string;
  email: string;
  initial: Champs;
}) {
  const [champs, setChamps] = useState<Champs>(initial);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const router = useRouter();
  const textesSite = useTextes();
  const t = textesSite.modifierProfil;

  function changer(cle: keyof Champs, valeur: string) {
    setChamps((c) => ({ ...c, [cle]: valeur }));
    setErreur(null);
    setSucces(false);
  }

  async function enregistrer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const nomUtilisateur = normaliserNomUtilisateur(champs.nomUtilisateur);
    // Un compte créé avant le nom d'utilisateur peut le laisser vide ; s'il est rempli, il doit être valide.
    const probleme = (nomUtilisateur ? validerNomUtilisateur(nomUtilisateur) : null) ?? validerInfosPrivees(champs);
    if (probleme) {
      setErreur(traduireErreur(textesSite, probleme));
      return;
    }
    setEnvoi(true);
    const supabase = createClient();
    const [publics, prives] = await Promise.all([
      nomUtilisateur !== initial.nomUtilisateur
        ? supabase.from("profils_publics").update({ nom_utilisateur: nomUtilisateur || null }).eq("id", id)
        : Promise.resolve({ error: null }),
      supabase
        .from("profils_prives")
        .update({
          nom: champs.nom.trim() || null,
          telephone: champs.telephone.trim() || null,
          adresse: champs.adresse.trim() || null,
        })
        .eq("id", id),
    ]);
    setEnvoi(false);
    const echec = publics.error ?? prives.error;
    if (echec) {
      // 23505 : nom d'utilisateur déjà pris (règle « unique » de la base).
      setErreur(
        echec.code === "23505"
          ? traduireErreur(textesSite, MESSAGE_NOM_PRIS)
          : t.echecInfos(`${echec.code ?? "?"} · ${echec.message}`),
      );
      return;
    }
    setChamps((c) => ({ ...c, nomUtilisateur }));
    setSucces(true);
    router.refresh();
  }

  return (
    <form onSubmit={enregistrer} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <p className={etiquette}>{t.infoPrenom}</p>
        <p className="mt-1 py-2.5">{prenom || "—"}</p>
      </div>
      <div>
        <p className={etiquette}>{t.infoEmail}</p>
        <p className="mt-1 break-all py-2.5">{email || "—"}</p>
      </div>
      <label className="block">
        <span className={etiquette}>{t.infoNomUtilisateur}</span>
        <input
          value={champs.nomUtilisateur}
          onChange={(e) => changer("nomUtilisateur", e.target.value)}
          maxLength={NOM_UTILISATEUR_MAX}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t.nomUtilisateurVide}
          className={champ}
        />
      </label>
      <label className="block">
        <span className={etiquette}>{t.infoNom}</span>
        <input
          value={champs.nom}
          onChange={(e) => changer("nom", e.target.value)}
          maxLength={NOM_MAX}
          autoComplete="family-name"
          placeholder={t.facultatif}
          className={champ}
        />
      </label>
      <label className="block">
        <span className={etiquette}>{t.infoTelephone}</span>
        <input
          type="tel"
          inputMode="tel"
          value={champs.telephone}
          onChange={(e) => changer("telephone", e.target.value)}
          autoComplete="tel"
          placeholder="06 12 34 56 78"
          className={champ}
        />
      </label>
      <label className="block">
        <span className={etiquette}>{t.infoAdresse}</span>
        <input
          value={champs.adresse}
          onChange={(e) => changer("adresse", e.target.value)}
          maxLength={ADRESSE_MAX}
          autoComplete="street-address"
          placeholder={t.facultatif}
          className={champ}
        />
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button
          type="submit"
          disabled={envoi}
          className="bg-noir px-5 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60"
        >
          {envoi ? textesSite.commun.envoi : t.enregistrerInfos}
        </button>
        <p role={erreur ? "alert" : "status"} className={`text-sm ${erreur ? "font-semibold text-rouge" : "text-noir/70"}`}>
          {erreur ?? (succes ? t.infosEnregistrees : "")}
        </p>
      </div>
    </form>
  );
}
