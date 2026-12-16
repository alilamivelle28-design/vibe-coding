"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { basculerMot, COMMENTAIRE_MAX, contientMot, nettoyerCommentaire, tonDesEtoiles, type EtatMission } from "@/lib/notes";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";

// La mission d'une conversation acceptée, en haut du fil :
// 1. l'un des deux la marque « terminée » ; 2. chacun note l'autre (1 à 5 étoiles, commentaire facultatif).
// La base vérifie tout (016_notes.sql) : participant, mission terminée, une seule note, personne notée = l'autre.
export default function CarteMission({ demande, prenom, etat }: { demande: string; prenom: string; etat: EtatMission }) {
  const t = useTextes().mission;
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [etoiles, setEtoiles] = useState(0);
  const [survol, setSurvol] = useState(0);
  const [commentaire, setCommentaire] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function terminer() {
    if (!window.confirm(t.confirmerTerminer)) return;
    setEnvoi(true);
    const { error } = await createClient().rpc("terminer_mission", { mission: demande });
    setEnvoi(false);
    if (error) return setErreur(t.echecTerminer);
    setErreur(null);
    setOuvert(true);
    router.refresh();
  }

  async function noter(e: React.FormEvent) {
    e.preventDefault();
    if (!etoiles) return setErreur(t.choisisEtoiles);
    setEnvoi(true);
    const { error } = await createClient()
      .from("notes")
      .insert({ demande, etoiles, commentaire: nettoyerCommentaire(commentaire) });
    setEnvoi(false);
    if (error) return setErreur(t.echec);
    setErreur(null);
    router.refresh();
  }

  const cadre = "border-b-2 border-noir/10 bg-lavande/60 px-4 py-3 text-sm";
  const alerte = erreur && (
    <p role="alert" className="mt-2 font-semibold text-rouge">
      {erreur}
    </p>
  );

  // 1. Pas encore terminée.
  if (!etat.terminee_le) {
    return (
      <div className={cadre}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">{t.question(prenom)}</p>
          <button
            type="button"
            onClick={terminer}
            disabled={envoi}
            className="bg-noir px-3 py-1.5 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60"
          >
            {t.terminer}
          </button>
        </div>
        {alerte}
      </div>
    );
  }

  // 3. Déjà notée.
  if (etat.mes_etoiles) {
    return (
      <div className={cadre}>
        <p>
          <span className="font-semibold">{t.terminee}</span> · {t.merci(prenom, etat.mes_etoiles)}
        </p>
      </div>
    );
  }

  // 2. Terminée, pas encore notée : un bouton qui ouvre le formulaire.
  if (!ouvert) {
    return (
      <div className={`${cadre} flex flex-wrap items-center justify-between gap-2`}>
        <p className="font-semibold">{t.terminee}</p>
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="bg-violet px-3 py-1.5 font-titres text-base uppercase tracking-wide text-noir hover:bg-violet-fonce dark:hover:brightness-125"
        >
          ★ {t.noter(prenom)}
        </button>
      </div>
    );
  }

  const mots = etoiles ? (t.mots[tonDesEtoiles(etoiles)] ?? []) : [];
  const affichees = survol || etoiles;
  return (
    <form onSubmit={noter} className={`${cadre} max-h-[55%] overflow-y-auto`}>
      <fieldset>
        <legend className="font-titres text-xl uppercase">{t.noter(prenom)}</legend>
        <div role="radiogroup" aria-label={t.choisisEtoiles} className="mt-1 flex gap-1" onMouseLeave={() => setSurvol(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={etoiles === n}
              aria-label={t.etoile(n)}
              onClick={() => setEtoiles(n)}
              onMouseEnter={() => setSurvol(n)}
              className={`text-3xl leading-none transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-rouge ${n <= affichees ? "text-caramel dark:text-caramel-fonce" : "text-noir/25"}`}
            >
              ★
            </button>
          ))}
        </div>
      </fieldset>
      {mots.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-noir/60">{t.motsProposes}</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {mots.map((mot) => {
              const actif = contientMot(commentaire, mot);
              return (
                <li key={mot}>
                  <button
                    type="button"
                    aria-pressed={actif}
                    onClick={() => setCommentaire((c) => basculerMot(c, mot))}
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${actif ? "border-violet-fonce bg-violet-fonce text-white dark:text-encre" : "border-noir/20 bg-white hover:border-noir"}`}
                  >
                    {mot}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <label className="mt-3 block">
        <span className="text-xs font-semibold uppercase tracking-wide text-noir/60">{t.commentaire}</span>
        <input
          type="text"
          value={commentaire}
          maxLength={COMMENTAIRE_MAX}
          onChange={(e) => setCommentaire(e.target.value)}
          className="mt-1 w-full border border-noir bg-white px-3 py-2 text-base outline-none focus:ring-2 focus:ring-rouge"
        />
        <span className="mt-0.5 block text-right text-xs text-noir/50">
          {commentaire.length}/{COMMENTAIRE_MAX}
        </span>
      </label>
      <p className="text-xs text-noir/60">🔒 {t.anonyme}</p>
      {alerte}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={envoi}
          className="bg-noir px-4 py-2 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60"
        >
          {t.envoyer}
        </button>
        <button
          type="button"
          onClick={() => setOuvert(false)}
          className="border border-noir px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white"
        >
          {t.plusTard}
        </button>
      </div>
    </form>
  );
}
