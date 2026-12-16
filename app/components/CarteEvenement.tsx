import Link from "next/link";
import type { Dictionnaire } from "@/lib/i18n/textes";
import { formatPeriode, nomCampus, pastilleDate, type Evenement } from "@/lib/evenements";

// Fonds clairs de la palette ESP, en alternance d'une carte à l'autre (comme les cartes des campus).
const FONDS = ["bg-lavande", "bg-rose", "bg-jaune/40", "bg-gris"];
const PASTILLES = ["bg-violet", "bg-rouge text-white", "bg-jaune", "bg-noir text-white"];

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";

// Une carte d'événement : pastille de date, titre, campus, horaires, lieu, description,
// puis les tâches ouvertes aux étudiants (chacune est aussi une annonce « Je cherche »).
export default function CarteEvenement({
  evenement,
  rang,
  admin,
  t: textesSite,
}: {
  evenement: Evenement;
  rang: number;
  admin: boolean;
  t: Dictionnaire;
}) {
  const t = textesSite.evenements;
  const { jour, mois } = pastilleDate(evenement.debut, textesSite.locale);
  const taches = [...(evenement.taches_evenement ?? [])].sort((a, b) => Number(a.pourvue) - Number(b.pourvue));
  const ouvertes = taches.filter((tache) => !tache.pourvue).length;

  return (
    <article className={`flex flex-col overflow-hidden rounded-[28px] ${FONDS[rang % FONDS.length]}`}>
      <div className="flex gap-4 p-5">
        <div
          aria-hidden
          className={`flex size-20 shrink-0 -rotate-3 flex-col items-center justify-center rounded-[20px] ${PASTILLES[rang % PASTILLES.length]}`}
        >
          <span className="font-titres text-4xl leading-none">{jour}</span>
          <span className="font-titres text-sm uppercase">{mois}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold first-letter:uppercase">{formatPeriode(evenement.debut, evenement.fin, textesSite.dates)}</p>
          <h2 className="mt-1 break-words font-titres text-2xl uppercase leading-tight">{evenement.titre}</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
            <li className="rounded-full bg-white px-2.5 py-1">
              <span aria-hidden>📍 </span>
              {nomCampus(evenement.campus, textesSite.commun.tousLesCampus)}
            </li>
            {evenement.horaires && <li className="rounded-full bg-white px-2.5 py-1">🕒 {evenement.horaires}</li>}
          </ul>
        </div>
      </div>
      <div className="flex flex-col gap-3 px-5 pb-5">
        {evenement.lieu && <p className="text-sm font-semibold">{evenement.lieu}</p>}
        <p className="whitespace-pre-line leading-relaxed text-noir/80">{evenement.description}</p>

        {taches.length > 0 && (
          <section aria-label={t.tachesOuvertes} className="rounded-[20px] bg-white p-4">
            <h3 className="font-manuscrit text-2xl leading-none text-rouge">
              {ouvertes > 0 ? t.besoinDeToi : t.toutesPourvues}
            </h3>
            <ul className="mt-2 flex flex-col gap-2">
              {taches.map((tache) => (
                <li key={tache.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className={`font-semibold ${tache.pourvue ? "text-noir/60 line-through" : ""}`}>{tache.titre}</span>
                  <span className="rounded-full border border-noir px-2 py-0.5 text-xs font-semibold">
                    {textesSite.listes.categories[tache.categorie] ?? tache.categorie}
                  </span>
                  {tache.remunere && (
                    <span className="rounded-full bg-caramel-fonce px-2 py-0.5 text-xs font-semibold text-white">{t.remunere}</span>
                  )}
                  {tache.pourvue && <span className="text-xs font-semibold text-noir/60">{t.pourvue}</span>}
                </li>
              ))}
            </ul>
            {ouvertes > 0 && (
              <Link
                href={`/annonces?evenement=${evenement.id}`}
                className={`mt-3 inline-block bg-noir px-3 py-1.5 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge ${focus}`}
              >
                {t.proposerAide}
              </Link>
            )}
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {evenement.lien ? (
            <a
              href={evenement.lien}
              target="_blank"
              rel="noopener noreferrer"
              className={`text-sm font-semibold underline underline-offset-4 hover:text-rouge ${focus}`}
            >
              {evenement.source === "espub" ? t.surEspub : t.enSavoirPlus}
              <span className="sr-only">{t.nouvelOnglet}</span>
            </a>
          ) : (
            <span />
          )}
          {admin && (
            <Link
              href={`/evenements/${evenement.id}`}
              className={`border border-noir bg-white px-3 py-1.5 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white ${focus}`}
            >
              {t.gerer}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
