import { Suspense } from "react";
import Link from "next/link";
import BoutonPublier from "@/app/components/BoutonPublier";
import { COLONNES_ANNONCE, type Annonce } from "@/app/components/CarteAnnonce";
import EnTete from "@/app/components/EnTete";
import { ajouterPhotos } from "@/app/components/photosAnnonces";
import RechercheAnnonces from "@/app/components/RechercheAnnonces";
import VueAnnonces from "@/app/components/VueAnnonces";
import type { Progression } from "@/app/components/JaugeGain";
import { CAMPUS, estCampus, estCategorie, estEnLigne, estTypeAnnonce, FAMILLES_CATEGORIES, nettoyerRecherche } from "@/lib/annonces";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

type Filtres = Promise<{ [cle: string]: string | string[] | undefined }>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const choix = "mt-1 w-full border border-noir bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-rouge";

export default async function Annonces({ searchParams }: { searchParams: Filtres }) {
  const t = await textes();
  const f = t.filAriane;
  return (
    <>
      <EnTete chemin={[{ texte: f.annonces }]} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <h1 className="font-titres text-5xl uppercase">
          {t.annonces.titreLes} <span className="bg-jaune px-2">{t.annonces.titreAnnonces}</span>
        </h1>
        <p className="mt-2 -rotate-1 font-manuscrit text-3xl text-violet-fonce">{t.annonces.accroche}</p>
        {/* Les deux sous-pages (offres / demandes) : des onglets qui gardent les autres filtres. */}
        <Suspense fallback={null}>
          <OngletsType searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={null}>
          <Recherche searchParams={searchParams} />
        </Suspense>
        {/* Une seule ligne : le menu des filtres à gauche, « Publier une annonce » à droite. */}
        <div className="mt-6 flex items-start justify-between gap-3">
          <Suspense fallback={<BoutonFiltres actifs={0} />}>
            <MenuFiltres searchParams={searchParams} />
          </Suspense>
          <BoutonPublier />
        </div>
        <Suspense fallback={<p className="mt-8 text-noir/60">{t.annonces.chargement}</p>}>
          <ListeAnnonces searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

// Les filtres valides de l'adresse (?type=…&categorie=…&campus=…) ; une valeur inconnue est ignorée.
async function lireFiltres(searchParams: Filtres) {
  const parametres = await searchParams;
  return {
    type: estTypeAnnonce(parametres.type) ? parametres.type : "",
    categorie: estCategorie(parametres.categorie) ? parametres.categorie : "",
    campus: estCampus(parametres.campus) ? parametres.campus : "",
    // ?evenement=… : seulement les annonces des tâches de cet événement (lien depuis la page Événements).
    evenement: typeof parametres.evenement === "string" && UUID.test(parametres.evenement) ? parametres.evenement : "",
    // ?q=… : un mot-clé cherché dans le titre et la description.
    q: nettoyerRecherche(parametres.q),
  };
}

async function BoutonFiltres({ actifs }: { actifs: number }) {
  const t = (await textes()).annonces;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap border border-noir bg-white px-4 py-3 sm:px-5 font-titres text-lg uppercase tracking-wide group-open:bg-noir group-open:text-white">
      {t.filtrer}
      {actifs > 0 && (
        <span className="grid size-6 place-items-center rounded-full bg-jaune font-sans text-sm text-noir">
          {actifs}
          <span className="sr-only">{t.filtresActifs(actifs)}</span>
        </span>
      )}
      <span aria-hidden className="text-sm transition group-open:rotate-180">
        ▾
      </span>
    </span>
  );
}

// Le menu déroulant des filtres (élément <details> : marche aussi sans JavaScript).
// Sur ordinateur il s'ouvre par-dessus la liste ; sur téléphone il prend toute la largeur.
async function MenuFiltres({ searchParams }: { searchParams: Filtres }) {
  const { type, categorie, campus, q } = await lireFiltres(searchParams);
  const actifs = [categorie, campus].filter(Boolean).length;
  const textesSite = await textes();
  const t = textesSite.annonces;
  const listes = textesSite.listes;

  return (
    <details className="group relative">
      <summary className="cursor-pointer list-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge [&::-webkit-details-marker]:hidden">
        <BoutonFiltres actifs={actifs} />
      </summary>
      <form
        method="get"
        className="absolute left-0 z-20 mt-2 grid w-[calc(100vw-2.5rem)] gap-3 rounded-[28px] bg-lavande p-5 shadow-lg sm:w-96"
      >
        {/* Le type se choisit avec les onglets : on le garde quand on applique les filtres. */}
        {type && <input type="hidden" name="type" value={type} />}
        {q && <input type="hidden" name="q" value={q} />}
        <label className="text-sm font-semibold">
          {t.categorie}
          <select name="categorie" defaultValue={categorie} className={choix}>
            <option value="">{t.toutes}</option>
            {FAMILLES_CATEGORIES.map((famille, i) => (
              <optgroup key={famille.nom} label={listes.familles[i]}>
                {Object.keys(famille.categories).map((valeur) => (
                  <option key={valeur} value={valeur}>
                    {listes.categories[valeur]}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          {t.campus}
          <select name="campus" defaultValue={campus} className={choix}>
            <option value="">{t.tous}</option>
            {Object.entries(CAMPUS).map(([valeur, texte]) => (
              <option key={valeur} value={valeur}>
                {texte}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-3">
          <button type="submit" className="flex-1 bg-noir px-5 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge">
            {t.appliquer}
          </button>
          {(categorie || campus) && (
            <Link href={type ? `/annonces?type=${type}` : "/annonces"} className="self-center text-sm font-semibold underline underline-offset-4 hover:text-rouge">
              {t.toutEffacer}
            </Link>
          )}
        </div>
      </form>
    </details>
  );
}

// Les onglets « Tout / Offres d'aide / Demandes d'aide » : chacun est une sous-page (?type=…).
async function OngletsType({ searchParams }: { searchParams: Filtres }) {
  const { type, categorie, campus, evenement, q } = await lireFiltres(searchParams);
  const t = (await textes()).annonces.onglets;
  const lien = (valeur: string) => {
    const params = new URLSearchParams();
    if (valeur) params.set("type", valeur);
    if (categorie) params.set("categorie", categorie);
    if (campus) params.set("campus", campus);
    if (evenement) params.set("evenement", evenement);
    if (q) params.set("q", q);
    const texte = params.toString();
    return texte ? `/annonces?${texte}` : "/annonces";
  };
  const onglet = (actif: boolean) =>
    `flex-1 px-2 py-2.5 text-center font-titres text-sm uppercase tracking-wide sm:px-4 sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge ${actif ? "bg-noir text-white" : "bg-white hover:bg-lavande"}`;
  return (
    <nav aria-label={t.titre} className="mt-6 flex overflow-hidden rounded-full border-2 border-noir">
      <Link href={lien("")} aria-current={!type ? "page" : undefined} className={onglet(!type)}>
        {t.tout}
      </Link>
      <Link href={lien("propose")} aria-current={type === "propose" ? "page" : undefined} className={`border-x-2 border-noir ${onglet(type === "propose")}`}>
        {t.propose}
      </Link>
      <Link href={lien("cherche")} aria-current={type === "cherche" ? "page" : undefined} className={onglet(type === "cherche")}>
        {t.cherche}
      </Link>
    </nav>
  );
}

async function ListeAnnonces({ searchParams }: { searchParams: Filtres }) {
  const { supabase, id: moi } = await exigerConnexion();
  const { type, categorie, campus, evenement, q } = await lireFiltres(searchParams);

  // Les annonces de tâches pourvues (événements) sortent du flux ; les demandes déjà reçues restent.
  let requete = supabase
    .from("annonces")
    .select(COLONNES_ANNONCE)
    .eq("cloturee", false)
    .order("cree_le", { ascending: false })
    .limit(100);
  if (type) requete = requete.eq("type", type);
  if (categorie) requete = requete.eq("categorie", categorie);
  if (campus) requete = requete.eq("campus", campus);
  if (evenement) requete = requete.eq("evenement", evenement);
  // Le mot-clé est nettoyé (nettoyerRecherche) : ni virgule ni parenthèse ne peut changer le filtre.
  if (q) requete = requete.or(`titre.ilike.%${q}%,description.ilike.%${q}%`);
  const [{ data, error }, { data: envoyees }, { data: infoEvenement }, progression, favoris] = await Promise.all([
    requete.overrideTypes<Annonce[], { merge: false }>(),
    supabase.rpc("mes_demandes_envoyees").select("annonce"),
    evenement
      ? supabase.from("evenements").select("titre").eq("id", evenement).maybeSingle<{ titre: string }>()
      : Promise.resolve({ data: null }),
    chargerProgression(supabase, moi),
    chargerMesFavoris(supabase),
  ]);
  // Les pdp des auteurs : liens temporaires vers l'espace privé des photos.
  // Les annonces sans modification depuis 30 jours sont expirées : elles sortent de la liste.
  const maintenant = new Date().getTime();
  const annonces = data ? await ajouterPhotos(supabase, data.filter((a) => estEnLigne(a, maintenant))) : [];
  const textesSite = await textes();
  const t = textesSite.annonces;
  const listes = textesSite.listes;

  return (
    <>
      {evenement && (
        <p className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-[20px] bg-rose px-4 py-3 text-sm font-semibold">
          <span>
            {t.tachesEvenement(infoEvenement?.titre ?? null)}
          </span>
          <Link href="/annonces" className="underline underline-offset-4 hover:text-rouge">
            {t.voirToutes}
          </Link>
        </p>
      )}
      {error ? (
        <p role="alert" className="mt-8 font-semibold text-rouge">
          {t.erreurChargement}
        </p>
      ) : annonces.length === 0 ? (
        <div className="mt-8 rounded-[28px] border border-dashed border-noir/40 p-8 text-center">
          <p className="font-manuscrit text-3xl text-rouge">
            {q ? t.recherche.rien(q) : type || categorie || campus || evenement ? t.rienDansFiltre : t.aucune}
          </p>
          <p className="mt-2 text-noir/70">{q || type || categorie || campus ? t.publierIA.texte : t.lanceToi}</p>
          {/* Rien ne correspond : on propose de demander. Le formulaire s'ouvre en « Je cherche »,
              avec le mot-clé (ou la catégorie) déjà écrit pour l'IA. */}
          {(q || type || categorie || campus) && (
            <Link
              href={lienDemandeIA(q || (categorie ? listes.categories[categorie] : ""))}
              className="mt-5 inline-flex min-h-11 items-center gap-2 bg-violet px-5 py-3 font-titres text-lg uppercase tracking-wide text-noir hover:bg-violet-fonce focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge dark:hover:brightness-125"
            >
              <span aria-hidden>✨</span> {t.publierIA.bouton}
            </Link>
          )}
        </div>
      ) : (
        <VueAnnonces annonces={annonces} moi={moi} progression={progression} favoris={favoris} demandees={((envoyees ?? []) as { annonce: string }[]).map((d) => d.annonce)} />
      )}
    </>
  );
}

// Le lien « Publie ta demande en 30 s avec l'IA » : le formulaire en « Je cherche », la phrase déjà écrite.
function lienDemandeIA(phrase: string): string {
  const params = new URLSearchParams({ type: "cherche" });
  if (phrase) params.set("phrase", phrase);
  return `/annonces/nouvelle?${params}`;
}

// La barre de recherche (composant à part) avec les filtres lus dans l'adresse.
async function Recherche({ searchParams }: { searchParams: Filtres }) {
  return <RechercheAnnonces {...await lireFiltres(searchParams)} />;
}

// Pour la jauge « ce que tu y gagnes » : mes missions par catégorie (017), mon total et le top 10 de mon campus.
// Si quelque chose manque (fonction pas encore en base…), pas de jauge : la page reste utilisable.
async function chargerProgression(
  supabase: Awaited<ReturnType<typeof exigerConnexion>>["supabase"],
  moi: string,
): Promise<Progression | null> {
  const [{ data: missions, error }, { data: profil }] = await Promise.all([
    supabase.rpc("mes_missions_par_categorie"),
    supabase.from("profils_publics").select("campus").eq("id", moi).maybeSingle<{ campus: string | null }>(),
  ]);
  if (error || !missions) return null;
  const parCategorie: Record<string, number> = {};
  let total = 0;
  for (const m of missions as { categorie: string; missions: number }[]) {
    parCategorie[m.categorie] = m.missions;
    total += m.missions;
  }
  const campus = estCampus(profil?.campus) ? profil.campus : null;
  let classementCampus: Progression["classementCampus"] = null;
  if (campus) {
    const { data: lignes } = await supabase.rpc("classement", { critere: "missions", campus_choisi: campus });
    classementCampus = ((lignes ?? []) as { id: string; nb_missions: number }[]).map((l) => ({ id: l.id, nb_missions: l.nb_missions }));
  }
  return { moi, parCategorie, total, campus, classementCampus };
}

// Les annonces que j'ai mises en favori (la base ne renvoie que les miennes : 019_favoris.sql).
// Si la table n'existe pas encore, pas de cœur : la page reste utilisable.
async function chargerMesFavoris(supabase: Awaited<ReturnType<typeof exigerConnexion>>["supabase"]): Promise<string[] | null> {
  const { data, error } = await supabase.from("favoris").select("annonce");
  if (error || !data) return null;
  return (data as { annonce: string }[]).map((f) => f.annonce);
}
