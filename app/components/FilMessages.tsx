"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BoutonsReponse from "./BoutonsReponse";
import { AideBrouillon, IdeesReponse } from "./AideMessage";
import ChoixGif from "./ChoixGif";
import { gifDuMessage, lienGif, texteGif } from "@/lib/giphy";
import {
  ajouterMessage,
  COLONNES_MESSAGE,
  explicationStatut,
  heureMessage,
  jourMessage,
  memeJour,
  RAFRAICHISSEMENT_MS,
  TEXTE_MAX,
  validerTexte,
  type Conversation,
  type Message,
} from "@/lib/messagerie";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";
import { traduireErreur } from "@/lib/i18n/textes";

// Le fil d'une conversation : la demande de contact en premier, puis mes messages à droite (violet),
// ceux de l'autre à gauche (blanc). Tant que la demande n'est pas acceptée, le champ d'écriture est bloqué.
// Les nouveaux messages arrivent en direct (temps réel Supabase), avec un rafraîchissement de secours.
// La base vérifie à chaque fois que je suis l'un des deux participants (012_messagerie.sql).
export default function FilMessages({
  conversation,
  moi,
  initiaux,
}: {
  conversation: Conversation;
  moi: string;
  initiaux: Message[];
}) {
  const { id: demande, prenom, statut, je_demande, demande_texte, demande_le } = conversation;
  const ouverte = statut === "acceptee";
  const textesSite = useTextes();
  const t = textesSite.messagerie;
  const dates = textesSite.dates;
  const explication = explicationStatut(conversation, textesSite.explications);
  const [messages, setMessages] = useState(initiaux);
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  // L'aide de l'IA : une note sous la case (proposition à relire, IA qui travaille ou erreur) et le texte d'avant,
  // pour pouvoir annuler une proposition. Rien n'est envoyé sans le clic sur « Envoyer ».
  const [noteIA, setNoteIA] = useState<{ sorte: "info" | "attente" | "erreur"; texte: string } | null>(null);
  const [texteAvantIA, setTexteAvantIA] = useState<string | null>(null);
  const caseTexte = useRef<HTMLTextAreaElement>(null);
  const bas = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [supabase] = useState(createClient);

  // Marque comme lus les messages reçus, puis met à jour la pastille du menu et la liste.
  const marquerLus = useCallback(async () => {
    const { data } = await supabase
      .from("messages")
      .update({ lu_le: new Date().toISOString() })
      .eq("demande", demande)
      .neq("auteur", moi)
      .is("lu_le", null)
      .select("id");
    if (data?.length) router.refresh();
  }, [supabase, demande, moi, router]);

  const recharger = useCallback(async () => {
    const { data } = await supabase
      .from("messages")
      .select(COLONNES_MESSAGE)
      .eq("demande", demande)
      .order("cree_le", { ascending: true })
      .limit(500);
    if (!data) return;
    setMessages((avant) => (data as Message[]).reduce(ajouterMessage, avant));
    if ((data as Message[]).some((m) => m.auteur !== moi && !m.lu_le)) marquerLus();
  }, [supabase, demande, moi, marquerLus]);

  // Demande pas encore acceptée : on regarde de temps en temps si la réponse est arrivée.
  useEffect(() => {
    if (ouverte) return;
    const minuteur = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, RAFRAICHISSEMENT_MS);
    return () => window.clearInterval(minuteur);
  }, [ouverte, router]);

  useEffect(() => {
    if (!ouverte) return;
    marquerLus();
    const canal = supabase
      .channel(`messages-${demande}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `demande=eq.${demande}` },
        (charge) => {
          const nouveau = charge.new as Message;
          setMessages((avant) => ajouterMessage(avant, nouveau));
          if (nouveau.auteur !== moi) marquerLus();
        },
      )
      .subscribe();
    const minuteur = window.setInterval(() => {
      if (document.visibilityState === "visible") recharger();
    }, RAFRAICHISSEMENT_MS);
    return () => {
      window.clearInterval(minuteur);
      supabase.removeChannel(canal);
    };
  }, [ouverte, supabase, demande, moi, marquerLus, recharger]);

  // Toujours voir le dernier message.
  useEffect(() => {
    bas.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  // Un GIF part tout seul, comme sur Teams : son message vaut « [gif:<identifiant>] » (lib/giphy.ts).
  async function envoyer(e?: React.FormEvent, gif?: string) {
    e?.preventDefault();
    if (envoi || !ouverte) return;
    const probleme = gif ? null : validerTexte(texte);
    if (probleme) {
      setErreur(traduireErreur(textesSite, probleme));
      return;
    }
    setEnvoi(true);
    setErreur(null);
    const { data, error } = await supabase
      .from("messages")
      .insert({ demande, texte: gif ? texteGif(gif) : texte.trim() })
      .select(COLONNES_MESSAGE)
      .single();
    setEnvoi(false);
    if (error || !data) {
      setErreur(t.echecEnvoi);
      return;
    }
    if (gif) {
      setMessages((avant) => ajouterMessage(avant, data as Message));
      router.refresh();
      return;
    }
    setTexte("");
    setNoteIA(null);
    setTexteAvantIA(null);
    setMessages((avant) => ajouterMessage(avant, data as Message));
    router.refresh();
  }

  const restant = TEXTE_MAX - texte.trim().length;

  // La proposition de l'IA remplit la case ; l'ancien texte est gardé pour « Annuler ».
  function proposerIA(proposition: string) {
    setTexteAvantIA(texte);
    setTexte(proposition.slice(0, TEXTE_MAX));
    setErreur(null);
    setNoteIA({ sorte: "info", texte: t.proposition });
    caseTexte.current?.focus();
  }
  function annulerIA() {
    if (texteAvantIA === null) return;
    setTexte(texteAvantIA);
    setTexteAvantIA(null);
    setNoteIA(null);
    caseTexte.current?.focus();
  }
  const signalerErreurIA = (texteErreur: string) => setNoteIA({ sorte: "erreur", texte: texteErreur });

  // Les idées de réponse apparaissent quand le dernier message vient de l'autre.
  const dernier = messages.at(-1);
  const dernierDeLautre = dernier ? dernier.auteur !== moi : !je_demande;

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto bg-papier px-4 py-4" aria-live="polite">
        <ol className="flex flex-col gap-1.5">
          {/* La demande de contact ouvre toujours le fil. */}
          <li aria-hidden className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-noir/60">
            {t.demandeContact(jourMessage(demande_le, new Date(), dates))}
          </li>
          <li className={`flex ${je_demande ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] rounded-[20px] border-2 border-dashed px-4 py-2 sm:max-w-[65%] ${
                je_demande ? "rounded-br-md border-violet-fonce/50 bg-lavande" : "rounded-bl-md border-noir/20 bg-white"
              }`}
            >
              <span className="sr-only">{t.demandeDe(je_demande ? t.toiMinuscule : prenom)}</span>
              <p className="whitespace-pre-line break-words leading-snug">{demande_texte}</p>
              <p className="mt-0.5 text-right text-[11px] text-noir/60">{heureMessage(demande_le, dates.locale)}</p>
            </div>
          </li>
          {explication && (
            <li className="mt-3 flex justify-center">
              <div
                role="status"
                className={`w-full max-w-md rounded-[20px] p-4 text-center ${
                  statut === "refusee" ? "bg-gris" : je_demande ? "bg-jaune/50" : "bg-lavande ring-2 ring-violet-fonce"
                }`}
              >
                <p className={`text-xs font-bold uppercase tracking-wide ${!je_demande && statut === "en_attente" ? "text-violet-fonce" : ""}`}>
                  {statut === "refusee" ? t.refusee : je_demande ? t.enAttente : t.demandeRecue}
                </p>
                <p className="mt-1 text-sm">{explication}</p>
                {statut === "en_attente" && !je_demande && <BoutonsReponse id={demande} prenom={prenom} />}
              </div>
            </li>
          )}
          {ouverte && messages.length === 0 && (
            <li className="mt-6 text-center">
              <p className="font-manuscrit text-3xl text-violet-fonce">{t.acceptee}</p>
              <p className="mt-1 text-sm text-noir/70">{t.premierMessage(prenom)}</p>
            </li>
          )}
          {messages.map((m, i) => {
            const deMoi = m.auteur === moi;
            const nouveauJour = !memeJour(i === 0 ? demande_le : messages[i - 1].cree_le, m.cree_le);
            const suiteDuMeme = !nouveauJour && i > 0 && messages[i - 1].auteur === m.auteur;
            const gif = gifDuMessage(m.texte);
            return (
              <Fragment key={m.id}>
                {nouveauJour && (
                  <li aria-hidden className="my-3 text-center text-xs font-semibold uppercase tracking-wide text-noir/60">
                    {jourMessage(m.cree_le, new Date(), dates)}
                  </li>
                )}
                <li className={`flex ${deMoi ? "justify-end" : "justify-start"} ${suiteDuMeme ? "" : "mt-2"}`}>
                  <div
                    className={`max-w-[80%] rounded-[20px] px-4 py-2 shadow-sm sm:max-w-[65%] ${
                      deMoi ? "rounded-br-md bg-violet text-noir" : "rounded-bl-md border border-noir/10 bg-white"
                    }`}
                  >
                    <span className="sr-only">{deMoi ? t.auteurToi : prenom} : </span>
                    {gif ? (
                      // eslint-disable-next-line @next/next/no-img-element -- GIF animé hébergé par GIPHY
                      <img src={lienGif(gif)} alt={t.gifEnvoye} loading="lazy" className="w-48 max-w-full rounded-xl" />
                    ) : (
                      <p className="whitespace-pre-line break-words leading-snug">{m.texte}</p>
                    )}
                    <p className={`mt-0.5 text-right text-[11px] ${deMoi ? "text-noir/60" : "text-noir/60"}`}>
                      {heureMessage(m.cree_le, dates.locale)}
                      {deMoi && m.lu_le && <span>{t.lu}</span>}
                    </p>
                  </div>
                </li>
              </Fragment>
            );
          })}
        </ol>
        <div ref={bas} />
      </div>

      <form onSubmit={envoyer} className="relative border-t-2 border-noir/10 bg-white p-3">
        {erreur && (
          <p role="alert" className="mb-2 text-sm font-semibold text-rouge">
            {erreur}
          </p>
        )}
        {/* Comme sur Teams : des idées de réponse au dernier message de l'autre, tant que la case est vide. */}
        {ouverte && dernierDeLautre && !texte.trim() && (
          <IdeesReponse conversation={demande} dernierMessage={dernier?.id ?? "demande"} choisir={proposerIA} />
        )}
        {noteIA && (
          <p
            role={noteIA.sorte === "erreur" ? "alert" : "status"}
            className={`mb-2 flex flex-wrap items-center gap-x-2 text-sm ${
              noteIA.sorte === "erreur" ? "font-semibold text-rouge" : "text-violet-fonce"
            }`}
          >
            <span>{noteIA.texte}</span>
            {noteIA.sorte === "info" && texteAvantIA !== null && (
              <button type="button" onClick={annulerIA} className="font-semibold underline underline-offset-2 hover:text-rouge">
                {t.annuler}
              </button>
            )}
          </p>
        )}
        {/* Sur téléphone, la case prend toute la largeur et les boutons passent dessous (sinon elle est trop étroite). */}
        <div className="flex flex-wrap items-end gap-2 sm:flex-nowrap">
          <AideBrouillon
            conversation={demande}
            brouillon={texte}
            desactive={!ouverte || envoi}
            remplacer={proposerIA}
            signalerErreur={signalerErreurIA}
            enCours={(oui) => setNoteIA((note) => (oui ? { sorte: "attente", texte: t.aideCharge } : note?.sorte === "attente" ? null : note))}
          />
          <ChoixGif desactive={!ouverte || envoi} envoyer={(id) => envoyer(undefined, id)} />
          <label htmlFor={`texte-${demande}`} className="sr-only">
            {t.tonMessageA(prenom)}
          </label>
          <textarea
            ref={caseTexte}
            id={`texte-${demande}`}
            value={texte}
            onChange={(e) => {
              setTexte(e.target.value);
              if (erreur) setErreur(null);
            }}
            onKeyDown={(e) => {
              // Entrée envoie, Maj + Entrée passe à la ligne (sur ordinateur).
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
                e.preventDefault();
                envoyer();
              }
            }}
            rows={1}
            disabled={!ouverte}
            maxLength={TEXTE_MAX + 50}
            placeholder={ouverte ? t.ecrisA(prenom) : statut === "refusee" ? t.fermee : t.attenteAcceptation}
            className="order-first max-h-40 min-h-11 w-full flex-1 basis-full resize-none sm:order-none sm:w-auto sm:basis-0 rounded-[20px] border border-noir/30 bg-papier px-4 py-2.5 text-base outline-none [field-sizing:content] focus:border-noir focus:ring-2 focus:ring-violet disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!ouverte || envoi || !texte.trim()}
            className="ml-auto h-11 shrink-0 bg-noir px-4 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-50"
          >
            {envoi ? "…" : t.envoyer}
          </button>
        </div>
        {restant < 100 && (
          <p className={`mt-1 text-right text-xs ${restant < 0 ? "font-semibold text-rouge" : "text-noir/60"}`}>
            {restant < 0 ? t.enTrop(-restant) : t.restants(restant)}
          </p>
        )}
      </form>
    </>
  );
}
