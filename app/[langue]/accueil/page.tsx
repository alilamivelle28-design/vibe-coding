import { Suspense } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import Avatar from "@/app/components/Avatar";
import { COLONNES_ANNONCE, COULEUR_TYPE, etiquetteType, type Annonce } from "@/app/components/CarteAnnonce";
import EnTete from "@/app/components/EnTete";
import FenetreFonctionnement from "@/app/components/FenetreFonctionnement";
import { chargerProfil } from "@/app/components/FicheProfil";
import { ajouterPhotos } from "@/app/components/photosAnnonces";
import { compteursMessagerie, etapesProfil, pourcentageProfil, salutation } from "@/lib/accueil";
import { CAMPUS, dateLimiteEnLigne, estEnLigne, type Campus } from "@/lib/annonces";
import { aujourdhuiParis, COLONNES_EVENEMENT, estAVenir, nomCampus, pastilleDate, type Evenement } from "@/lib/evenements";
import { formaterMoyenne } from "@/lib/notes";
import { chargerTopCampus } from "@/app/components/topCampus";
import { CLASSES_ETIQUETTE, etiquetteStatut, type Conversation } from "@/lib/messagerie";
import { estAccessoire, estPersonnage, ligneAlternance } from "@/lib/profil";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";
import bordeaux from "@/public/campus/bordeaux.jpg";
import lille from "@/public/campus/lille.jpg";
import lyon from "@/public/campus/lyon.jpg";
import nantes from "@/public/campus/nantes.jpg";
import paris from "@/public/campus/paris.jpg";
import strasbourg from "@/public/campus/strasbourg.jpg";
import toulouse from "@/public/campus/toulouse.jpg";
import { liensPhotos } from "@/app/components/liensPhotos";

const PHOTOS: Record<Campus, StaticImageData> = { paris, lyon, bordeaux, toulouse, nantes, lille, strasbourg };

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";
const boutonNoir = `inline-block bg-noir px-4 py-2 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge ${focus}`;

// Accueil des étudiants connectés : un aperçu de chaque page de l'appli, avec un lien pour y aller.
// Tout ce qui s'affiche ici est public (prénoms, annonces, événements) ou m'appartient (mes compteurs) :
// aucune coordonnée n'est lue, la base ne me renvoie que mes propres conversations (RLS).
export default async function Accueil() {
  const a = (await textes()).accueil;
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <Suspense fallback={<Bandeau />}>
          <BandeauBienvenue />
        </Suspense>
        <div className="mt-3 flex justify-end">
          <FenetreFonctionnement
            ouvrirAuto
            classeLien="text-sm font-semibold uppercase tracking-wide underline underline-offset-4 hover:text-rouge"
          />
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          <Suspense fallback={<Tuile titre={a.lesAnnonces} couleur="bg-jaune" lien="/annonces" className="lg:col-span-2"><Chargement /></Tuile>}>
            <ApercuAnnonces />
          </Suspense>
          <Suspense fallback={<Tuile titre={a.monProfil} couleur="bg-violet" lien="/profil"><Chargement /></Tuile>}>
            <ApercuProfil />
          </Suspense>
          <Suspense fallback={<Tuile titre={a.messagerie} couleur="bg-rouge" lien="/messagerie" fond="bg-lavande"><Chargement /></Tuile>}>
            <ApercuMessagerie />
          </Suspense>
          {/* Événements et podium empilés à côté de la messagerie : pas de trou dans la grille. */}
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
            <Suspense fallback={<Tuile titre={a.evenements} couleur="bg-caramel" lien="/evenements" fond="bg-rose"><Chargement /></Tuile>}>
              <ApercuEvenements />
            </Suspense>
            <Suspense fallback={<Tuile titre={a.topCampus} couleur="bg-jaune" lien="/classement" className="flex-1"><Chargement /></Tuile>}>
              <TopCampus />
            </Suspense>
          </div>
          <Suspense fallback={<Tuile titre={a.lesCampus} couleur="bg-violet-fonce" lien="/campus" className="lg:col-span-3"><Chargement /></Tuile>}>
            <ApercuCampus />
          </Suspense>
        </div>
      </main>
    </>
  );
}

// ——— Le bandeau de bienvenue ———

async function Bandeau({ prenom, bonjour, avatar }: { prenom?: string; bonjour?: string; avatar?: React.ReactNode }) {
  const a = (await textes()).accueil;
  return (
    <section className="relative overflow-hidden rounded-[32px] bg-ciel px-6 py-8 sm:px-10 sm:py-10">
      <div aria-hidden className="absolute -right-10 -top-12 hidden size-48 rounded-full bg-jaune sm:block" />
      <div aria-hidden className="absolute -bottom-10 right-40 hidden size-24 rotate-12 rounded-3xl bg-violet sm:block" />
      <div className="relative flex flex-wrap items-center justify-between gap-6">
        <div className="min-w-0">
          <h1 className="font-titres text-4xl uppercase leading-[0.95] text-blanc sm:text-6xl">
            {bonjour ?? a.bonjour}
            {prenom ? (
              <>
                {" "}
                <span className="break-words">{prenom}</span>
              </>
            ) : null}
          </h1>
          <p className="mt-2 -rotate-1 font-manuscrit text-3xl text-rouge sm:text-4xl">{a.accroche}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/annonces/nouvelle"
              className={`inline-flex items-center gap-1 bg-violet px-4 py-2.5 font-titres text-lg uppercase tracking-wide text-noir hover:bg-violet-fonce dark:hover:bg-violet dark:hover:brightness-125 ${focus}`}
            >
              <span aria-hidden>+</span> {a.publierAnnonce}
            </Link>
            <Link
              href="/annonces"
              className={`bg-noir px-4 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge ${focus}`}
            >
              {a.voirAnnonces}
            </Link>
          </div>
        </div>
        {avatar}
      </div>
    </section>
  );
}

async function BandeauBienvenue() {
  const { supabase, id } = await exigerConnexion();
  const donnees = await chargerProfil(supabase, id);
  const profil = donnees?.profil;
  const a = (await textes()).accueil;
  return (
    <Bandeau
      prenom={profil?.prenom}
      bonjour={salutation(new Date(), a)}
      avatar={
        profil ? (
          <Link href="/profil" aria-label={a.voirMonProfil} className={`hidden shrink-0 rounded-full sm:block ${focus}`}>
            <Avatar
              prenom={profil.prenom}
              photo={donnees.lienPhoto}
              personnage={profil.personnage ?? (profil.photo ? null : "violet")}
              accessoire={profil.accessoire}
              className="size-28 -rotate-3 border-4 border-white text-4xl"
            />
          </Link>
        ) : null
      }
    />
  );
}

// ——— Une tuile : pastille de couleur + titre, contenu, lien vers la page ———

async function Tuile({
  titre,
  couleur,
  lien,
  texteLien,
  fond = "bg-white",
  className = "",
  children,
}: {
  titre: string;
  couleur: string;
  lien: string;
  texteLien?: string;
  fond?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const t = await textes();
  return (
    <section className={`flex min-w-0 flex-col rounded-[28px] p-5 sm:p-6 ${fond} ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 font-titres text-2xl uppercase">
          <span aria-hidden className={`h-3 w-8 rounded-full ${couleur}`} />
          <Link href={lien} className={`hover:text-rouge ${focus}`}>
            {titre}
          </Link>
        </h2>
        <Link href={lien} className={`shrink-0 text-sm font-bold uppercase tracking-wide hover:text-rouge ${focus}`}>
          {texteLien ?? t.commun.voirTout} <span aria-hidden>→</span>
          <span className="sr-only"> : {titre}</span>
        </Link>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

async function Chargement() {
  const t = await textes();
  return <p className="text-noir/60">{t.commun.chargement}</p>;
}

async function Erreur({ quoi }: { quoi: string }) {
  const t = await textes();
  return (
    <p role="alert" className="font-semibold text-rouge">
      {t.commun.erreurRecharge(quoi)}
    </p>
  );
}

function Vide({ children }: { children: React.ReactNode }) {
  return <p className="rounded-[20px] border border-dashed border-noir/40 p-5 text-center font-manuscrit text-2xl text-rouge">{children}</p>;
}

// ——— Annonces : les 3 dernières des autres étudiants ———

async function ApercuAnnonces() {
  const { supabase, id: moi } = await exigerConnexion();
  const maintenant = new Date().getTime();
  const [{ data, error }, { count }] = await Promise.all([
    supabase
      .from("annonces")
      .select(COLONNES_ANNONCE)
      .eq("cloturee", false)
      .neq("auteur", moi)
      .order("cree_le", { ascending: false })
      .limit(12)
      .overrideTypes<Annonce[], { merge: false }>(),
    // Sans les annonces expirées (30 jours sans modification), sauf les tâches d'événements.
    supabase
      .from("annonces")
      .select("id", { count: "exact", head: true })
      .eq("cloturee", false)
      .or(`modifie_le.gte.${dateLimiteEnLigne(maintenant)},evenement.not.is.null`),
  ]);
  const annonces = data ? await ajouterPhotos(supabase, data.filter((a) => estEnLigne(a, maintenant)).slice(0, 3)) : [];
  const t = await textes();
  const a = t.accueil;

  return (
    <Tuile titre={a.lesAnnonces} couleur="bg-jaune" lien="/annonces" className="lg:col-span-2">
      {count ? (
        <p className="-mt-2 mb-3 text-sm text-noir/70">
          {a.annoncesEnLigne(count)}
        </p>
      ) : null}
      {error ? (
        <Erreur quoi={a.erreurAnnonces} />
      ) : annonces.length === 0 ? (
        <Vide>{a.aucuneAnnonce}</Vide>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-3">
          {annonces.map((annonce) => {
            const auteur = annonce.profils_publics;
            return (
              <li key={annonce.id}>
                <Link
                  href={`/profil/${annonce.auteur}`}
                  className={`flex h-full flex-col rounded-[20px] border-2 border-noir/10 p-4 hover:border-noir ${focus}`}
                >
                  <span className="flex flex-wrap gap-1.5 text-xs font-semibold">
                    <span className={`rounded-full px-2.5 py-0.5 ${COULEUR_TYPE[annonce.type]}`}>{etiquetteType(t, annonce, moi)}</span>
                    <span className="rounded-full border border-noir px-2.5 py-0.5">{t.listes.categories[annonce.categorie] ?? annonce.categorie}</span>
                  </span>
                  <span className="mt-2 line-clamp-2 flex-1 font-titres text-xl uppercase leading-tight">{annonce.titre}</span>
                  <span className="mt-3 flex items-center gap-2">
                    <Avatar
                      prenom={auteur?.prenom ?? "?"}
                      photo={annonce.lienPhoto ?? null}
                      personnage={auteur?.personnage ?? (auteur?.photo ? null : "violet")}
                      accessoire={auteur?.accessoire ?? null}
                      className="size-8 text-sm"
                    />
                    <span className="min-w-0 truncate text-sm font-semibold">
                      {auteur?.prenom ?? t.commun.unEtudiant}
                      {annonce.campus && <span className="font-normal text-noir/60"> · {CAMPUS[annonce.campus]}</span>}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Tuile>
  );
}

// ——— Mon profil : pdp, complétude, compétences ———

async function ApercuProfil() {
  const { supabase, id } = await exigerConnexion();
  const donnees = await chargerProfil(supabase, id);
  if (!donnees) {
    return (
      <Tuile titre={(await textes()).accueil.monProfil} couleur="bg-violet" lien="/profil">
        <Erreur quoi={(await textes()).accueil.erreurProfil} />
      </Tuile>
    );
  }
  const { profil, lienPhoto, competences, experiences, annonces } = donnees;
  const t = await textes();
  const a = t.accueil;
  const etapes = etapesProfil({ ...profil, competences: competences.length, experiences: experiences.length }, a.etapes);
  const pourcentage = pourcentageProfil(etapes);
  const aFaire = etapes.filter((e) => !e.faite).slice(0, 2);
  const alternance = ligneAlternance(profil, t.alternance);

  return (
    <Tuile titre={a.monProfil} couleur="bg-violet" lien="/profil" texteLien={t.commun.voir}>
      <div className="flex items-center gap-4">
        <Avatar
          prenom={profil.prenom}
          photo={lienPhoto}
          personnage={profil.personnage ?? (profil.photo ? null : "violet")}
          accessoire={profil.accessoire}
          className="size-16 text-2xl"
        />
        <div className="min-w-0">
          <p className="truncate font-titres text-2xl uppercase leading-tight">{profil.prenom}</p>
          {alternance && <p className="line-clamp-2 text-sm text-noir/70">{alternance}</p>}
          <p className="text-sm text-noir/70">
            {[profil.formation, profil.campus && `📍 ${CAMPUS[profil.campus] ?? profil.campus}`].filter(Boolean).join(" · ") ||
              a.aCompleter}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <p className="flex justify-between text-sm font-semibold">
          <span>{a.profilComplete}</span>
          <span>{pourcentage} %</span>
        </p>
        <div
          role="progressbar"
          aria-label={a.profilComplete}
          aria-valuenow={pourcentage}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-1 h-3 overflow-hidden rounded-full bg-gris"
        >
          <div className="h-full rounded-full bg-violet-fonce" style={{ width: `${pourcentage}%` }} />
        </div>
        {aFaire.length > 0 && (
          <ul className="mt-3 grid gap-1 text-sm">
            {aFaire.map((e) => (
              <li key={e.texte}>
                <Link href={e.lien} className={`font-semibold underline underline-offset-4 hover:text-rouge ${focus}`}>
                  {e.texte}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {competences.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5 text-xs font-semibold" aria-label={a.mesCompetences}>
          {competences.slice(0, 5).map((c) => (
            <li key={c} className="rounded-full bg-lavande px-2.5 py-1">
              {c}
            </li>
          ))}
          {competences.length > 5 && <li className="px-1 py-1 text-noir/60">+{competences.length - 5}</li>}
        </ul>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        <p className="text-sm text-noir/70">
          {a.annoncesPubliees(annonces.length)}
        </p>
        <Link href="/profil/modifier" className={boutonNoir}>
          {t.commun.modifier}
        </Link>
      </div>
    </Tuile>
  );
}

// ——— Messagerie : compteurs + 3 dernières conversations (5 sur ordi, pour remplir la colonne) ———

async function ApercuMessagerie() {
  const { supabase } = await exigerConnexion();
  const { data, error } = await supabase.rpc("mes_conversations");
  const conversations = (data ?? []) as Conversation[];
  const { nonLus, recues, envoyees } = compteursMessagerie(conversations);
  const recentes = conversations.slice(0, 5);
  const t = await textes();
  const a = t.accueil;

  // Les pdp : liens temporaires vers l'espace privé des photos.
  const liens = await liensPhotos(supabase, recentes.map((c) => c.photo));

  return (
    <Tuile titre={a.messagerie} couleur="bg-rouge" lien="/messagerie" fond="bg-lavande">
      {error ? (
        <Erreur quoi={a.erreurConversations} />
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-2 text-center">
            <Compteur nombre={nonLus} texte={a.nonLus(nonLus)} couleur="bg-rouge text-white" />
            <Compteur nombre={recues} texte={a.demandesRecues(recues)} couleur="bg-violet-fonce text-white" />
            <Compteur nombre={envoyees} texte={a.enAttente} couleur="bg-jaune text-noir" />
          </ul>
          {recentes.length === 0 ? (
            <p className="mt-4 text-sm text-noir/70">
              {a.pasDeConversation}
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-2">
              {recentes.map((c, i) => {
                const etiquette = etiquetteStatut(c, t.statuts);
                return (
                  <li key={c.id} className={i >= 3 ? "max-lg:hidden" : undefined}>
                    <Link
                      href={`/messagerie/${c.id}`}
                      className={`flex items-center gap-3 rounded-[20px] bg-white px-3 py-2 hover:bg-violet ${focus}`}
                    >
                      <Avatar
                        prenom={c.prenom}
                        photo={c.photo ? (liens.get(c.photo) ?? null) : null}
                        personnage={estPersonnage(c.personnage) ? c.personnage : null}
                        accessoire={estAccessoire(c.accessoire) ? c.accessoire : null}
                        className="size-10 text-base"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className={`truncate ${c.non_lus ? "font-bold" : "font-semibold"}`}>{c.prenom}</span>
                          {etiquette && (
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${CLASSES_ETIQUETTE[etiquette.couleur]}`}>
                              {etiquette.texte}
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-xs font-semibold uppercase tracking-wide text-violet-fonce">{c.titre}</span>
                      </span>
                      {c.non_lus > 0 && (
                        <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-rouge px-1.5 text-xs leading-5 text-white">
                          {c.non_lus}
                          <span className="sr-only">{a.nonLusSr(c.non_lus)}</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {recues > 0 && (
            <Link
              href="/profil/modifier#demandes-recues"
              className={`mt-3 text-sm font-semibold underline underline-offset-4 hover:text-rouge ${focus}`}
            >
              {a.repondre(recues)}
            </Link>
          )}
        </>
      )}
    </Tuile>
  );
}

function Compteur({ nombre, texte, couleur }: { nombre: number; texte: string; couleur: string }) {
  return (
    <li className="rounded-[20px] bg-white px-1 py-3">
      <span className={`mx-auto grid size-10 place-items-center rounded-full font-titres text-xl ${nombre ? couleur : "bg-gris text-noir/50"}`}>
        {nombre}
      </span>
      <span className="mt-1 block text-xs font-semibold uppercase tracking-wide">{texte}</span>
    </li>
  );
}

// ——— Événements : les 3 prochains ———

const PASTILLES_EVENEMENT = ["bg-violet", "bg-rouge text-white", "bg-jaune"];

async function ApercuEvenements() {
  const { supabase } = await exigerConnexion();
  const aujourdhui = aujourdhuiParis();
  const { data, error } = await supabase
    .from("evenements")
    .select(COLONNES_EVENEMENT)
    .or(`debut.gte.${aujourdhui},fin.gte.${aujourdhui}`)
    .order("debut")
    .limit(20)
    .overrideTypes<Evenement[], { merge: false }>();
  const evenements = (data ?? []).filter((e) => estAVenir(e, aujourdhui)).slice(0, 3);
  const t = await textes();
  const a = t.accueil;

  return (
    <Tuile titre={a.evenements} couleur="bg-caramel" lien="/evenements" fond="bg-rose">
      {error ? (
        <Erreur quoi={a.erreurEvenements} />
      ) : evenements.length === 0 ? (
        <Vide>{a.aucunEvenement}</Vide>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-3">
          {evenements.map((e, i) => {
            const { jour, mois } = pastilleDate(e.debut, t.locale);
            const taches = (e.taches_evenement ?? []).filter((t) => !t.pourvue).length;
            return (
              <li key={e.id}>
                <Link href="/evenements" className={`flex h-full gap-3 rounded-[20px] bg-white p-3 hover:ring-2 hover:ring-noir ${focus}`}>
                  <span
                    aria-hidden
                    className={`flex size-14 shrink-0 -rotate-3 flex-col items-center justify-center rounded-[16px] ${PASTILLES_EVENEMENT[i % PASTILLES_EVENEMENT.length]}`}
                  >
                    <span className="font-titres text-2xl leading-none">{jour}</span>
                    <span className="font-titres text-xs uppercase">{mois}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="sr-only">{a.leJour(jour, mois)}</span>
                    <span className="line-clamp-2 font-titres text-lg uppercase leading-tight">{e.titre}</span>
                    <span className="mt-1 block text-xs font-semibold text-noir/70">📍 {nomCampus(e.campus, t.commun.tousLesCampus)}</span>
                    {taches > 0 && (
                      <span className="mt-1 inline-block rounded-full bg-rouge px-2 py-0.5 text-[11px] font-semibold text-white">
                        {a.tachesAPourvoir(taches)}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Tuile>
  );
}

// ——— Campus : les 7 photos, avec le nombre d'annonces ———

async function ApercuCampus() {
  const { supabase, id } = await exigerConnexion();
  const [{ data, error }, { data: moi }] = await Promise.all([
    // Seule la colonne campus est lue : aucune coordonnée, aucun texte d'annonce.
    supabase.from("annonces").select("campus").not("campus", "is", null).eq("cloturee", false).limit(1000),
    supabase.from("profils_publics").select("campus").eq("id", id).maybeSingle<{ campus: Campus | null }>(),
  ]);
  const compte = new Map<string, number>();
  for (const { campus } of (data ?? []) as { campus: string }[]) compte.set(campus, (compte.get(campus) ?? 0) + 1);
  // Mon campus en premier.
  const liste = (Object.entries(CAMPUS) as [Campus, string][]).sort(
    ([a], [b]) => Number(b === moi?.campus) - Number(a === moi?.campus),
  );
  const t = (await textes()).accueil;

  return (
    <Tuile titre={t.lesCampus} couleur="bg-violet-fonce" lien="/campus" className="lg:col-span-3">
      <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0">
        {liste.map(([cle, nom]) => {
          const n = compte.get(cle) ?? 0;
          return (
            <li key={cle} className="w-36 shrink-0 lg:w-auto">
              <Link
                href={`/annonces?campus=${cle}`}
                aria-label={t.campusDe(nom, error ? t.voirLesAnnonces : t.nAnnonces(n))}
                className={`group relative block aspect-[4/5] overflow-hidden rounded-[20px] ${focus}`}
              >
                <Image
                  src={PHOTOS[cle]}
                  alt=""
                  placeholder="blur"
                  fill
                  sizes="160px"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-encre/80 via-encre/10 to-transparent" />
                {cle === moi?.campus && (
                  <span className="absolute left-2 top-2 rounded-full bg-jaune px-2 py-0.5 text-[11px] font-semibold">{t.monCampus}</span>
                )}
                <span className="absolute bottom-2 left-3 right-2 text-blanc">
                  <span className="block font-titres text-xl uppercase leading-none drop-shadow">{nom}</span>
                  {!error && (
                    <span className="text-xs font-semibold">
                      {t.nAnnonces(n)}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Tuile>
  );
}

// ——— Le podium des campus : les 3 premiers, avec la star de chacun. Le détail est dans Classement › Campus ———

// Ordre d'affichage du podium : 2e à gauche, 1er au centre, 3e à droite.
const PODIUM = [
  { place: 1, ordre: "order-2", hauteur: "h-36 sm:h-44", avatar: "size-16 text-2xl sm:size-20", medaille: "🥇" },
  { place: 2, ordre: "order-1", hauteur: "h-28 sm:h-36", avatar: "size-14 text-xl sm:size-16", medaille: "🥈" },
  { place: 3, ordre: "order-3", hauteur: "h-24 sm:h-28", avatar: "size-14 text-xl sm:size-16", medaille: "🥉" },
];

async function TopCampus() {
  const { supabase, id: moi } = await exigerConnexion();
  const { top, erreur, lienPhoto } = await chargerTopCampus(supabase);
  const textesSite = await textes();
  const t = textesSite.accueil;

  return (
    <Tuile titre={t.topCampus} couleur="bg-jaune" lien="/classement?critere=campus" texteLien={t.voirClassement} className="flex-1">
      {erreur && !top.length ? (
        <Erreur quoi={t.erreurTop} />
      ) : !top.length ? (
        <Vide>{t.aucunTop}</Vide>
      ) : (
        <>
          <p className="-mt-2 mb-4 text-sm text-noir/60">{t.topIntro}</p>
          <ol className="mx-auto mt-auto grid w-full max-w-3xl grid-cols-3 items-end gap-2 sm:gap-4">
            {PODIUM.map(({ place, ordre, hauteur, avatar, medaille }) => {
              const c = top[place - 1];
              if (!c) return <li key={place} aria-hidden className={ordre} />;
              const star = c.meilleur;
              return (
                <li key={c.campus} className={`flex min-w-0 flex-col items-center ${ordre}`}>
                  <span className="sr-only">{t.rangCampus(place)} : </span>
                  <Link
                    href={star.id === moi ? "/profil" : `/profil/${star.id}`}
                    className={`group flex min-w-0 max-w-full flex-col items-center text-center ${focus}`}
                  >
                    <span className="relative">
                      <Avatar
                        prenom={star.prenom}
                        photo={lienPhoto(star.photo)}
                        personnage={estPersonnage(star.personnage) ? star.personnage : null}
                        accessoire={estAccessoire(star.accessoire) ? star.accessoire : null}
                        className={`${avatar} border-4 border-white`}
                      />
                      <span aria-hidden className="absolute -bottom-1 -right-1 text-2xl leading-none">{medaille}</span>
                    </span>
                    <span className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-violet-fonce sm:text-[11px]">⭐ {t.starDuCampus}</span>
                    <span className="block max-w-full truncate font-semibold group-hover:text-rouge">{star.prenom}</span>
                    <span className="block text-xs text-noir/70">
                      {star.nb_notes > 0 ? `★ ${formaterMoyenne(star.moyenne, textesSite.locale)}` : t.missionsCampus(star.nb_missions)}
                    </span>
                  </Link>
                  <Link
                    href="/classement?critere=campus"
                    className={`group relative mt-2 flex w-full flex-col items-center justify-start overflow-hidden rounded-t-[18px] pt-3 text-blanc ${hauteur} ${focus}`}
                  >
                    <Image src={PHOTOS[c.campus]} alt="" placeholder="blur" fill sizes="(min-width: 768px) 260px, 33vw" className="object-cover transition duration-300 group-hover:scale-105" />
                    <span aria-hidden className={`absolute inset-0 ${place === 1 ? "bg-violet-fonce/80 dark:bg-encre/70" : "bg-encre/65"}`} />
                    <span className="relative font-titres text-4xl leading-none drop-shadow sm:text-5xl" aria-hidden>{place}</span>
                    <span className="relative mt-1 max-w-full truncate px-1 font-titres text-lg uppercase leading-none drop-shadow sm:text-2xl">{CAMPUS[c.campus]}</span>
                    <span className="relative mt-1 text-[11px] font-semibold sm:text-xs">
                      {t.missionsCampus(c.missions)}
                      {c.moyenne !== null && <span className="hidden sm:inline"> · ★ {formaterMoyenne(c.moyenne, textesSite.locale)}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Tuile>
  );
}
