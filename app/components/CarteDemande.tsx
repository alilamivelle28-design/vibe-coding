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
  const etat = acceptee ? t.acceptee : demande.statut === "refusee" ? t.refusee : t.enAttente;

  return (
    <article className={`rounded-[28px] p-6 ${acceptee ? "bg-ciel/30" : "bg-gris"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <span className="rounded-full border border-noir px-2.5 py-1">« {demande.titre} »</span>
        <span className={`rounded-full px-2.5 py-1 ${acceptee ? "bg-noir text-white" : "bg-white"}`}>{etat}</span>
      </div>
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
