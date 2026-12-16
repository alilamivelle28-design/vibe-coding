"use client";

import { useEffect, useRef, useState } from "react";
import { ACTIONS_BROUILLON, type ActionBrouillon } from "@/lib/redaction-messagerie";
import { useTextes } from "@/lib/i18n/client";
import { traduireErreur } from "@/lib/i18n/textes";

// L'aide à l'écriture de la messagerie, comme sur Teams (route /api/messagerie-ia) :
// - IdeesReponse : au-dessus de la case, 2 ou 3 idées de réponse au dernier message reçu, qui arrivent toutes seules ;
// - AideBrouillon : le bouton ✨ à côté de la case, pour reformuler, rendre plus poli, plus court ou plus fun.
// Rien n'est jamais envoyé par l'IA : une bulle ou une retouche remplit la case, l'étudiant relit et clique sur « Envoyer ».
// Si l'IA est lente ou en panne, un message clair s'affiche et la case reste utilisable à la main.

type Resultat = { ok: true; reponses?: string[]; message?: string } | { ok: false; erreur: string | null };

async function appelerIA(corps: object, signal: AbortSignal): Promise<Resultat> {
  const reponse = await fetch("/api/messagerie-ia", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corps),
    signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
  });
  const donnees = (await reponse.json()) as { reponses?: string[]; message?: string; erreur?: string };
  if (reponse.ok) return { ok: true, ...donnees };
  return { ok: false, erreur: donnees.erreur ?? null };
}

export function IdeesReponse({
  conversation,
  dernierMessage,
  choisir,
}: {
  conversation: string;
  dernierMessage: string; // change à chaque nouveau message reçu : de nouvelles idées sont demandées
  choisir: (texte: string) => void;
}) {
  const textesSite = useTextes();
  const t = textesSite.messagerie;
  // Les idées sont rangées avec le message auquel elles répondent : un nouveau message efface les anciennes.
  const [resultat, setResultat] = useState<{ pour: string; idees: string[] | null } | null>(null);

  // Les idées arrivent toutes seules, comme sur Teams. Si l'IA est lente ou en panne, on n'affiche rien :
  // la case reste là pour écrire à la main.
  useEffect(() => {
    const controle = new AbortController();
    appelerIA({ conversation, mode: "reponses" }, controle.signal)
      .then((r) => {
        if (!controle.signal.aborted) setResultat({ pour: dernierMessage, idees: r.ok && r.reponses?.length ? r.reponses : null });
      })
      .catch(() => {
        if (!controle.signal.aborted) setResultat({ pour: dernierMessage, idees: null });
      });
    return () => controle.abort();
  }, [conversation, dernierMessage]);

  const aJour = resultat?.pour === dernierMessage;
  if (aJour && !resultat.idees) return null;

  return (
    <div className="mb-2" aria-live="polite">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-noir/60">
        {aJour ? t.ideesTitre : t.ideesCharge}
      </p>
      {aJour ? (
        <ul className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap" aria-label={t.ideesTitre}>
          {resultat.idees!.map((idee) => (
            <li key={idee} className="shrink-0 sm:shrink">
              <button
                type="button"
                onClick={() => choisir(idee)}
                className="max-w-[16rem] truncate rounded-full border-2 border-violet-fonce bg-lavande px-3 py-1.5 text-left text-sm text-noir hover:bg-violet sm:max-w-none sm:whitespace-normal"
                title={idee}
              >
                {idee}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-8 w-28 animate-pulse rounded-full bg-lavande" />
          ))}
        </div>
      )}
    </div>
  );
}

export function AideBrouillon({
  conversation,
  brouillon,
  desactive,
  remplacer,
  signalerErreur,
  enCours,
}: {
  conversation: string;
  brouillon: string;
  desactive: boolean;
  remplacer: (texte: string) => void;
  signalerErreur: (erreur: string) => void;
  enCours: (oui: boolean) => void;
}) {
  const textesSite = useTextes();
  const t = textesSite.messagerie;
  const [ouvert, setOuvert] = useState(false);
  const [charge, setCharge] = useState(false);
  const boite = useRef<HTMLDivElement>(null);
  const appel = useRef<AbortController | null>(null);

  // Le menu se ferme en touchant ailleurs ou avec Échap.
  useEffect(() => {
    if (!ouvert) return;
    const clic = (e: PointerEvent) => {
      if (!boite.current?.contains(e.target as Node)) setOuvert(false);
    };
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    document.addEventListener("pointerdown", clic);
    document.addEventListener("keydown", touche);
    return () => {
      document.removeEventListener("pointerdown", clic);
      document.removeEventListener("keydown", touche);
    };
  }, [ouvert]);
  useEffect(() => () => appel.current?.abort(), []);

  async function retoucher(action: ActionBrouillon) {
    setOuvert(false);
    if (!brouillon.trim()) {
      signalerErreur(t.aideVide);
      return;
    }
    setCharge(true);
    enCours(true);
    const controle = new AbortController();
    appel.current = controle;
    try {
      const resultat = await appelerIA({ conversation, mode: "brouillon", action, brouillon }, controle.signal);
      if (controle.signal.aborted) return;
      if (resultat.ok && resultat.message) remplacer(resultat.message);
      else signalerErreur(!resultat.ok && resultat.erreur ? traduireErreur(textesSite, resultat.erreur) : t.aideEchec);
    } catch {
      if (controle.signal.aborted) return;
      signalerErreur(t.iaMuette);
    }
    setCharge(false);
    enCours(false);
  }

  return (
    <div ref={boite} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        disabled={desactive || charge}
        aria-expanded={ouvert}
        aria-haspopup="menu"
        aria-label={charge ? t.aideCharge : t.aide}
        title={t.aide}
        className={`grid h-11 w-11 place-items-center rounded-full border-2 border-violet-fonce bg-lavande text-xl hover:bg-violet disabled:cursor-not-allowed disabled:opacity-50 ${
          charge ? "animate-pulse" : ""
        }`}
      >
        <span aria-hidden>✨</span>
      </button>
      {ouvert && (
        <div
          role="menu"
          aria-label={t.aideTitre}
          className="absolute bottom-full left-0 z-20 mb-2 w-64 rounded-[20px] border-2 border-noir/10 bg-white p-2 shadow-lg"
        >
          <p className="px-2 pb-1 text-xs font-bold uppercase tracking-wide text-violet-fonce">{t.aideTitre}</p>
          {ACTIONS_BROUILLON.map((action) => (
            <button
              key={action}
              type="button"
              role="menuitem"
              onClick={() => retoucher(action)}
              className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-lavande"
            >
              {t.actions[action]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
