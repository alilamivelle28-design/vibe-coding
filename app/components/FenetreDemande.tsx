"use client";

import { useEffect, useRef, useState } from "react";
import { MESSAGE_MAX, messageErreurDemande, validateMessage } from "@/lib/demandes";
import { IDEE_MAX } from "@/lib/redaction";
import { createClient } from "@/lib/supabase/client";
import type { Annonce } from "./CarteAnnonce";

// Pop-in « Demander le contact » : un court message, puis l'auteur de l'annonce accepte ou non.
// `fermer(true)` si la demande est partie, `fermer(false)` si on a annulé.
export default function FenetreDemande({
  annonce,
  fermer,
}: {
  annonce: Annonce | null;
  fermer: (envoyee: boolean) => void;
}) {
  const fenetre = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  // L'assistant de rédaction : l'annonce (et ce que l'étudiant a déjà écrit) → une proposition de message à relire.
  const [redaction, setRedaction] = useState(false);
  const [infoIA, setInfoIA] = useState<string | null>(null);
  const [erreurIA, setErreurIA] = useState<string | null>(null);
  const [texteAvantIA, setTexteAvantIA] = useState<string | null>(null);
  const appelIA = useRef<AbortController | null>(null);
  // Le texte tel qu'il est au moment où l'IA répond (l'étudiant a pu continuer à écrire pendant l'attente).
  const messageActuel = useRef(message);
  useEffect(() => {
    messageActuel.current = message;
  }, [message]);

  useEffect(() => {
    if (annonce) fenetre.current?.showModal();
    else fenetre.current?.close();
  }, [annonce]);

  function oublierIA() {
    appelIA.current?.abort();
    appelIA.current = null;
    setRedaction(false);
    setInfoIA(null);
    setErreurIA(null);
    setTexteAvantIA(null);
  }

  function annuler() {
    setMessage("");
    setErreur(null);
    oublierIA();
    fermer(false);
  }

  // N'empêche jamais d'écrire à la main : la case reste modifiable pendant que l'IA rédige, et rien n'est envoyé
  // sans le clic sur « Envoyer la demande ».
  async function proposer() {
    if (!annonce || redaction) return;
    setInfoIA(null);
    setErreurIA(null);
    setRedaction(true);
    const controle = new AbortController();
    appelIA.current = controle;
    const idee = message.trim().slice(0, IDEE_MAX);
    let erreurFinale: string | null = null;
    try {
      const reponse = await fetch("/api/demande-ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ annonce: annonce.id, idee }),
        signal: AbortSignal.any([controle.signal, AbortSignal.timeout(50_000)]),
      });
      const resultat = (await reponse.json()) as { message?: string; erreur?: string };
      if (controle.signal.aborted) return;
      if (reponse.ok && resultat.message) {
        setTexteAvantIA(messageActuel.current.trim() ? messageActuel.current : null);
        setMessage(resultat.message.slice(0, MESSAGE_MAX));
        setErreur(null);
        setInfoIA("C'est une proposition : relis-la et modifie-la avant d'envoyer.");
      } else {
        erreurFinale = resultat.erreur ?? "L'IA n'a pas pu écrire ton message. Tu peux l'écrire à la main.";
      }
    } catch {
      if (controle.signal.aborted) return;
      erreurFinale = "L'IA ne répond pas pour le moment. Tu peux écrire ton message à la main.";
    }
    appelIA.current = null;
    setErreurIA(erreurFinale);
    setRedaction(false);
  }

  async function envoyer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    if (!annonce) return;
    const probleme = validateMessage(message);
    if (probleme) {
      setErreur(probleme);
      return;
    }
    setEnvoi(true);
    const { error } = await createClient().from("demandes").insert({ annonce: annonce.id, message: message.trim() });
    setEnvoi(false);
    if (error) {
      setErreur(messageErreurDemande(error));
      return;
    }
    setMessage("");
    setErreur(null);
    oublierIA();
    fermer(true);
  }

  const prenom = annonce?.profils_publics?.prenom ?? "l'auteur";

  return (
    <dialog
      ref={fenetre}
      aria-labelledby="titre-demande"
      onCancel={(e) => {
        e.preventDefault();
        annuler();
      }}
      onClick={(e) => e.target === e.currentTarget && annuler()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg bg-transparent p-0 backdrop:bg-encre/60"
    >
      <form onSubmit={envoyer} noValidate className="bg-papier p-6">
        <h2 id="titre-demande" className="font-titres text-3xl uppercase">
          Demander le contact
        </h2>
        <p className="mt-1 text-sm text-noir/70">
          Pour « {annonce?.titre} ». {prenom} lira ton message et choisira de partager ou non son téléphone et son
          e-mail. Les tiens ne seront visibles qu&apos;en cas d&apos;accord.
        </p>
        <div className="mt-5 border-l-8 border-rouge bg-gris/40 p-4">
          <p className="font-titres text-base uppercase tracking-wide">Pas les mots ? L&apos;IA propose un message</p>
          <p className="text-sm text-noir/70">
            Elle part de l&apos;annonce et de ce que tu as déjà écrit (tes dispos, ton besoin). Tu relis et tu modifies
            avant d&apos;envoyer. N&apos;y mets pas tes coordonnées.
          </p>
          <button
            type="button"
            onClick={proposer}
            disabled={redaction}
            className="mt-2 border border-noir bg-white px-4 py-3 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white disabled:opacity-60"
          >
            {redaction ? "L'IA écrit…" : "Proposer un message"}
          </button>
          <p role="status" aria-live="polite" className="mt-2 text-sm">
            {redaction && (
              <span className="animate-pulse">L&apos;IA écrit… Tu peux continuer à écrire à la main en attendant.</span>
            )}
            {!redaction && infoIA && <span className="font-semibold">{infoIA}</span>}
            {!redaction && erreurIA && <span className="font-semibold text-rouge">{erreurIA}</span>}
            {!redaction && infoIA && texteAvantIA !== null && (
              <button
                type="button"
                onClick={() => {
                  setMessage(texteAvantIA);
                  setTexteAvantIA(null);
                  setInfoIA(null);
                }}
                className="ml-2 underline hover:text-rouge"
              >
                Revenir à mon texte
              </button>
            )}
          </p>
        </div>
        <label htmlFor="message-demande" className="mt-5 block font-titres text-base uppercase tracking-wide">
          Ton message
        </label>
        <textarea
          id="message-demande"
          value={message}
          maxLength={MESSAGE_MAX}
          rows={5}
          onChange={(e) => {
            setMessage(e.target.value);
            setErreur(null);
          }}
          placeholder={`Salut ${prenom}, ton annonce m'intéresse parce que…`}
          aria-describedby="erreur-demande"
          className="mt-1 w-full border border-noir bg-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-rouge"
        />
        <p className="mt-1 text-right text-xs text-noir/60">
          {message.length} / {MESSAGE_MAX}
        </p>
        <p id="erreur-demande" role="alert" aria-live="polite" className="min-h-5 text-sm font-semibold text-rouge">
          {erreur}
        </p>
        <div className="mt-3 flex gap-3">
          <button
            type="button"
            onClick={annuler}
            className="flex-1 border border-noir px-4 py-3 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={envoi}
            className="flex-[2] bg-noir px-4 py-3 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60"
          >
            {envoi ? "Envoi…" : "Envoyer la demande"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
