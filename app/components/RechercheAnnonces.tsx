import Link from "next/link";
import { RECHERCHE_MAX } from "@/lib/annonces";
import { textes } from "@/lib/i18n/serveur";

// La barre de recherche par mot-clé : un simple formulaire GET (marche sans JavaScript),
// qui garde les onglets et les filtres déjà choisis.
export default async function RechercheAnnonces({
  type,
  categorie,
  campus,
  evenement,
  q,
}: {
  type: string;
  categorie: string;
  campus: string;
  evenement: string;
  q: string;
}) {
  const t = (await textes()).annonces.recherche;
  const sansMot = new URLSearchParams();
  if (type) sansMot.set("type", type);
  if (categorie) sansMot.set("categorie", categorie);
  if (campus) sansMot.set("campus", campus);
  if (evenement) sansMot.set("evenement", evenement);
  const lienEffacer = sansMot.size ? `/annonces?${sansMot}` : "/annonces";

  return (
    <form method="get" role="search" className="mt-4">
      {type && <input type="hidden" name="type" value={type} />}
      {categorie && <input type="hidden" name="categorie" value={categorie} />}
      {campus && <input type="hidden" name="campus" value={campus} />}
      {evenement && <input type="hidden" name="evenement" value={evenement} />}
      <label htmlFor="recherche" className="sr-only">
        {t.etiquette}
      </label>
      <div className="flex border-2 border-noir bg-white focus-within:ring-2 focus-within:ring-rouge">
        <span aria-hidden className="grid place-items-center pl-4 text-noir/60">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
        </span>
        <input
          id="recherche"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={RECHERCHE_MAX}
          placeholder={t.exemple}
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base outline-none"
        />
        <button type="submit" className="min-h-11 bg-noir px-4 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge sm:px-5">
          {t.chercher}
        </button>
      </div>
      {q && (
        <p className="mt-2 text-sm">
          {t.resultatsPour(q)}{" "}
          <Link href={lienEffacer} className="font-semibold underline underline-offset-4 hover:text-rouge">
            {t.effacer}
          </Link>
        </p>
      )}
    </form>
  );
}
