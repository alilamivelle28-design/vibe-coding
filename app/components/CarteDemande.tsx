import Link from "next/link";
import type { Demande } from "@/lib/demandes";
import BoutonsReponse from "./BoutonsReponse";
import type { Dictionnaire } from "@/lib/i18n/textes";

export default function CarteDemande({
  demande,
  recue = false,
  t: textesSite,
}: {
  demande: Demande;
  recue?: boolean;
  t: Dictionnaire;
}) {
  const t = textesSite.carteDemande;
  const dateCourte = new Intl.DateTimeFormat(textesSite.locale, { day: "numeric", month: "long" });
  const acceptee = demande.statut === "acceptee";

  return (
    <article className={`rounded-[28px] p-6 ${acceptee ? "bg-ciel/30" : "bg-gris"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <span className="rounded-full border border-noir px-2.5 py-1">« {demande.titre} »</span>
      </div>
      <Suivi statut={demande.statut} recue={recue} t={t.suivi} />
      <p className="mt-4 text-sm text-noir/60">
        {recue ? t.de : t.a} <span className="font-semibold text-noir">{demande.prenom}</span>, {t.le}{" "}
        {dateCourte.format(new Date(demande.cree_le))}
      </p>
      <p className="mt-2 whitespace-pre-line leading-relaxed">{demande.message}</p>
      {acceptee && (
        <dl className="mt-4 grid gap-2 border-t border-noir/20 pt-4 sm:grid-cols-2">
          <Coordonnee nom={t.telephone} valeur={demande.telephone} vide={t.nonRenseigne} />
          <Coordonnee nom={t.email} valeur={demande.email} vide={t.nonRenseigne} />
        </dl>
      )}
      {acceptee && (
        <Link
          href={`/messagerie/${demande.id}`}
          className="mt-4 inline-block bg-noir px-4 py-2 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge"
        >
          {t.ecrireA(demande.prenom)}
        </Link>
      )}
      {recue && demande.statut === "en_attente" && <BoutonsReponse id={demande.id} prenom={demande.prenom} />}
    </article>
  );
}

// Un téléphone non renseigné (facultatif depuis 018) : on le dit, plutôt qu'un tiret.
function Coordonnee({ nom, valeur, vide }: { nom: string; valeur: string | null; vide: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-noir/60">{nom}</dt>
      <dd className="mt-0.5 break-all font-semibold">{valeur ?? <span className="font-normal text-noir/60">{vide}</span>}</dd>
    </div>
  );
}

type EtatEtape = "faite" | "en_cours" | "a_venir" | "refusee";

// Le suivi en 3 étapes : envoyée (ou reçue) → acceptée → coordonnées visibles.
// Une demande refusée s'arrête à la 2e étape, en rouge. Une petite phrase dit où on en est.
// Seul celui qui reçoit voit un refus : la base montre « en attente » à celui qui a demandé (003).
function Suivi({
  statut,
  recue,
  t,
}: {
  statut: Demande["statut"];
  recue: boolean;
  t: Dictionnaire["carteDemande"]["suivi"];
}) {
  const etapes: { texte: string; etat: EtatEtape }[] = [
    { texte: recue ? t.recue : t.envoyee, etat: "faite" },
    statut === "refusee"
      ? { texte: t.refusee, etat: "refusee" }
      : { texte: t.acceptee, etat: statut === "acceptee" ? "faite" : "en_cours" },
    { texte: t.coordonnees, etat: statut === "acceptee" ? "faite" : "a_venir" },
  ];
  const phrase =
    statut === "acceptee" ? t.phraseAcceptee : statut === "refusee" ? t.phraseRefusee : recue ? t.phraseRecue : t.phraseEnvoyee;
  const nomEtat = { faite: t.etapeFaite, en_cours: t.etapeEnCours, a_venir: t.etapeAVenir, refusee: t.etapeFaite };
  const pastille: Record<EtatEtape, string> = {
    faite: "bg-noir text-white",
    en_cours: "border-2 border-noir bg-white text-noir",
    a_venir: "border-2 border-dashed border-noir/40 bg-white text-noir/60",
    refusee: "bg-rouge text-blanc",
  };

  return (
    <div className="mt-4">
      <ol aria-label={t.titre} className="grid grid-cols-3 text-center text-xs font-semibold">
        {etapes.map((etape, i) => (
          <li key={i} className="relative flex flex-col items-center gap-1.5">
            {/* Le trait qui relie à l'étape précédente. */}
            {i > 0 && (
              <span
                aria-hidden
                className={`absolute right-1/2 top-3.5 h-0.5 w-full -translate-y-1/2 ${etape.etat === "a_venir" ? "bg-noir/20" : "bg-noir"}`}
              />
            )}
            <span
              aria-hidden
              className={`relative z-10 grid size-7 place-items-center rounded-full text-sm ${pastille[etape.etat]} ${etape.etat === "en_cours" ? "motion-safe:animate-pulse" : ""}`}
            >
              {etape.etat === "refusee" ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="size-3.5">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              ) : etape.etat === "faite" ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              ) : (
                i + 1
              )}
            </span>
            <span className={etape.etat === "a_venir" ? "text-noir/60" : etape.etat === "refusee" ? "text-rouge" : ""}>
              {etape.texte}
              <span className="sr-only"> ({nomEtat[etape.etat]})</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-center font-manuscrit text-xl text-violet-fonce">{phrase}</p>
    </div>
  );
}
