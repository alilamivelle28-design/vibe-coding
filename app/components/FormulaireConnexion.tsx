"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { isSchoolEmail, SCHOOL_EMAIL_DOMAIN } from "@/lib/email";
import {
  ideesPseudo,
  MESSAGE_NOM_PRIS,
  normaliserNomUtilisateur,
  NOM_UTILISATEUR_MAX,
  type InfosInscription,
  validateInscription,
} from "@/lib/inscription";
import { messageErreurAuth } from "@/lib/messages-auth";
import { PASSWORD_MIN_LENGTH, validateNewPassword } from "@/lib/password";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";
import { traduireErreur } from "@/lib/i18n/textes";

type Mode = "connexion" | "inscription" | "oubli";
type Retour = { type: "erreur" | "ok"; texte: string } | null;

const champ =
  "mt-1 w-full border border-noir bg-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-rouge";
const etiquette = "mt-4 block font-titres text-base uppercase tracking-wide";
const infosVides: InfosInscription = { prenom: "", nomUtilisateur: "" };

function Badge({ publique }: { publique: boolean }) {
  const t = useTextes().connexion;
  return (
    <span
      className={`ml-2 rounded-full px-2 py-0.5 align-middle font-sans text-[11px] font-semibold normal-case tracking-normal ${
        publique ? "bg-ciel/30 text-noir" : "bg-noir text-white"
      }`}
    >
      {publique ? t.visibleParLesAutres : t.confidentiel}
    </span>
  );
}

const lien =
  "text-sm font-semibold underline underline-offset-4 hover:text-rouge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";

export default function FormulaireConnexion() {
  const [mode, setMode] = useState<Mode>("connexion");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [infos, setInfos] = useState<InfosInscription>(infosVides);
  const [retour, setRetour] = useState<Retour>(null);
  const [envoi, setEnvoi] = useState(false);
  // Position dans la liste des idées de pseudo (le bouton « autres idées » l'avance).
  const [departIdees, setDepartIdees] = useState(0);
  const router = useRouter();
  const textesSite = useTextes();
  const t = textesSite.connexion;
  const erreur = (message: string) => traduireErreur(textesSite, message);

  function changerInfo(cle: keyof InfosInscription, valeur: string) {
    setInfos((avant) => ({ ...avant, [cle]: valeur }));
    setRetour(null);
  }

  function changerMode(nouveau: Mode) {
    setMode(nouveau);
    setRetour(null);
    setMotDePasse("");
    setConfirmation("");
  }

  async function envoyer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();

    if (!isSchoolEmail(email)) {
      setRetour({
        type: "erreur",
        texte: t.adresseEcole(SCHOOL_EMAIL_DOMAIN),
      });
      return;
    }

    if (mode === "connexion" && motDePasse === "") {
      setRetour({ type: "erreur", texte: t.entreMotDePasse });
      return;
    }

    if (mode === "inscription") {
      const erreur = validateInscription(infos) ?? validateNewPassword(motDePasse, confirmation);
      if (erreur) {
        setRetour({ type: "erreur", texte: traduireErreur(textesSite, erreur) });
        return;
      }
    }

    const supabase = createClient();
    const adresse = email.trim().toLowerCase();
    const origine = window.location.origin;
    setEnvoi(true);

    if (mode === "inscription") {
      // Nom d'utilisateur déjà pris ? On prévient avant de créer le compte (la base refuse de toute façon un doublon).
      const { data: libre } = await supabase.rpc("nom_utilisateur_libre", { nom: infos.nomUtilisateur });
      if (libre === false) {
        setEnvoi(false);
        setRetour({ type: "erreur", texte: erreur(MESSAGE_NOM_PRIS) });
        return;
      }
    }

    if (mode === "connexion") {
      const { error } = await supabase.auth.signInWithPassword({ email: adresse, password: motDePasse });
      setEnvoi(false);
      if (error) {
        setRetour({ type: "erreur", texte: erreur(messageErreurAuth(error)) });
        return;
      }
      router.push("/accueil");
      return;
    }

    if (mode === "inscription") {
      const { error } = await supabase.auth.signUp({
        email: adresse,
        password: motDePasse,
        options: {
          emailRedirectTo: `${origine}/auth/confirm`,
          // Seulement le prénom et le nom d'utilisateur : le reste se remplit dans « Modifier le profil ».
          data: {
            prenom: infos.prenom.trim(),
            nom_utilisateur: normaliserNomUtilisateur(infos.nomUtilisateur),
          },
        },
      });
      setEnvoi(false);
      if (error) {
        setRetour({ type: "erreur", texte: erreur(messageErreurAuth(error)) });
        return;
      }
      setRetour({
        type: "ok",
        texte: t.presqueFini(adresse),
      });
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(adresse, {
      redirectTo: `${origine}/auth/recuperation`,
    });
    setEnvoi(false);
    if (error) {
      setRetour({ type: "erreur", texte: erreur(messageErreurAuth(error)) });
      return;
    }
    // Même message qu'il existe un compte ou non, pour ne pas révéler qui est inscrit.
    setRetour({
      type: "ok",
      texte: t.lienEnvoye,
    });
  }

  return (
    <form
      id="connexion"
      onSubmit={envoyer}
      noValidate
      className="w-full max-w-md border border-noir bg-white p-5 text-noir"
    >
      <h2 className="font-titres text-2xl uppercase tracking-wide">{t.titres[mode]}</h2>
      {mode === "oubli" && (
        <p className="mt-1 text-sm text-noir/70">
          {t.oubliIntro}
        </p>
      )}

      {mode === "inscription" && (
        <>
          <p className="mt-2 text-sm text-noir/70">
            {t.inscriptionIntro}
          </p>
          <label htmlFor="prenom" className={etiquette}>
            {t.prenom} <Badge publique />
          </label>
          <input id="prenom" name="prenom" autoComplete="given-name" value={infos.prenom}
            onChange={(e) => changerInfo("prenom", e.target.value)}
            aria-describedby="retour-formulaire" className={champ} />

          <label htmlFor="nom-utilisateur" className={etiquette}>
            {t.nomUtilisateur} <Badge publique />
          </label>
          <input id="nom-utilisateur" name="nom-utilisateur" autoComplete="username" autoCapitalize="none"
            spellCheck={false} maxLength={NOM_UTILISATEUR_MAX} placeholder={t.exempleNomUtilisateur}
            value={infos.nomUtilisateur}
            onChange={(e) => changerInfo("nomUtilisateur", e.target.value)}
            aria-describedby="aide-nom-utilisateur retour-formulaire" className={champ} />
          <p id="aide-nom-utilisateur" className="mt-1 text-xs text-noir/60">{t.aideNomUtilisateur}</p>
          <IdeesPseudo
            prenom={infos.prenom}
            depart={departIdees}
            choisi={normaliserNomUtilisateur(infos.nomUtilisateur)}
            onChoisir={(idee) => changerInfo("nomUtilisateur", idee)}
            onAutres={() => setDepartIdees((d) => d + 4)}
          />
        </>
      )}

      <label htmlFor="email" className={etiquette}>
        {t.email}
        {mode === "inscription" && <Badge publique={false} />}
      </label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder={t.exempleEmail(SCHOOL_EMAIL_DOMAIN)}
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setRetour(null);
        }}
        aria-describedby="retour-formulaire"
        className={champ}
      />

      {mode !== "oubli" && (
        <>
          <label htmlFor="mot-de-passe" className={etiquette}>
            {t.motDePasse}
          </label>
          <input
            id="mot-de-passe"
            name="mot-de-passe"
            type="password"
            autoComplete={mode === "inscription" ? "new-password" : "current-password"}
            value={motDePasse}
            onChange={(e) => {
              setMotDePasse(e.target.value);
              setRetour(null);
            }}
            aria-describedby="retour-formulaire"
            className={champ}
          />
        </>
      )}

      {mode === "inscription" && (
        <>
          <label htmlFor="confirmation" className={etiquette}>
            {t.confirmation}
          </label>
          <input
            id="confirmation"
            name="confirmation"
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => {
              setConfirmation(e.target.value);
              setRetour(null);
            }}
            aria-describedby="retour-formulaire"
            className={champ}
          />
        </>
      )}

      <p
        id="retour-formulaire"
        role={retour ? "alert" : undefined}
        className={`mt-2 text-sm ${retour?.type === "erreur" ? "font-semibold text-rouge" : "text-noir/70"}`}
      >
        {retour
          ? retour.texte
          : mode === "inscription"
            ? t.aideInscription(SCHOOL_EMAIL_DOMAIN, PASSWORD_MIN_LENGTH)
            : t.aideConnexion(SCHOOL_EMAIL_DOMAIN)}
      </p>

      <button
        type="submit"
        disabled={envoi}
        className="mt-4 flex w-full items-center justify-center gap-2 bg-noir px-5 py-3 font-titres text-lg uppercase tracking-wide text-white transition hover:bg-rouge disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
      >
        {envoi ? textesSite.commun.envoi : t.boutons[mode]} {!envoi && <span aria-hidden>→</span>}
      </button>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {mode === "connexion" && (
          <>
            <button type="button" onClick={() => changerMode("oubli")} className={lien}>
              {t.oublie}
            </button>
            <button
              type="button"
              onClick={() => changerMode("inscription")}
              className="border border-noir px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
            >
              {t.creerCompte}
            </button>
          </>
        )}
        {mode !== "connexion" && (
          <button type="button" onClick={() => changerMode("connexion")} className={lien}>
            {t.retourConnexion}
          </button>
        )}
      </div>
    </form>
  );
}

// Idées de pseudo drôles, construites à partir du prénom : un clic remplit le champ.
function IdeesPseudo({
  prenom,
  depart,
  choisi,
  onChoisir,
  onAutres,
}: {
  prenom: string;
  depart: number;
  choisi: string;
  onChoisir: (idee: string) => void;
  onAutres: () => void;
}) {
  const t = useTextes().connexion;
  const idees = ideesPseudo(prenom, depart);
  if (idees.length === 0) {
    return <p className="mt-2 font-manuscrit text-xl text-rouge">{t.ideesSansPrenom}</p>;
  }
  return (
    <div className="mt-2">
      <p className="font-manuscrit text-xl text-rouge">{t.ideesPseudo}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {idees.map((idee) => (
          <button
            key={idee}
            type="button"
            onClick={() => onChoisir(idee)}
            aria-pressed={choisi === idee}
            className={`rounded-full border border-noir px-3 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge ${
              choisi === idee ? "bg-noir text-white" : "bg-white hover:bg-lavande"
            }`}
          >
            @{idee}
          </button>
        ))}
        <button type="button" onClick={onAutres} className={`${lien} px-1`}>
          {t.autresIdees}
        </button>
      </div>
    </div>
  );
}
