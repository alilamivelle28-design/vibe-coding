import { Suspense } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import Avatar from "@/app/components/Avatar";
import { COLONNES_ANNONCE, COULEUR_TYPE, type Annonce } from "@/app/components/CarteAnnonce";
import EnTete from "@/app/components/EnTete";
import { chargerProfil } from "@/app/components/FicheProfil";
import { ajouterPhotos } from "@/app/components/photosAnnonces";
import { compteursMessagerie, etapesProfil, pourcentageProfil, salutation } from "@/lib/accueil";
import { CAMPUS, CATEGORIES, TYPES_ANNONCE, type Campus } from "@/lib/annonces";
import { aujourdhuiParis, COLONNES_EVENEMENT, estAVenir, nomCampus, pastilleDate, type Evenement } from "@/lib/evenements";
import { CLASSES_ETIQUETTE, etiquetteStatut, type Conversation } from "@/lib/messagerie";
import { estAccessoire, estPersonnage, ligneAlternance } from "@/lib/profil";
import { exigerConnexion } from "@/lib/supabase/connexion";
import bordeaux from "@/public/campus/bordeaux.jpg";
import lille from "@/public/campus/lille.jpg";
import lyon from "@/public/campus/lyon.jpg";
import nantes from "@/public/campus/nantes.jpg";
import paris from "@/public/campus/paris.jpg";
import strasbourg from "@/public/campus/strasbourg.jpg";
import toulouse from "@/public/campus/toulouse.jpg";

const PHOTOS: Record<Campus, StaticImageData> = { paris, lyon, bordeaux, toulouse, nantes, lille, strasbourg };

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";
const boutonNoir = `inline-block bg-noir px-4 py-2 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge ${focus}`;

// Accueil des étudiants connectés : un aperçu de chaque page de l'appli, avec un lien pour y aller.
// Tout ce qui s'affiche ici est public (prénoms, annonces, événements) ou m'appartient (mes compteurs) :
// aucune coordonnée n'est lue, la base ne me renvoie que mes propres conversations (RLS).
export default function Accueil() {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <Suspense fallback={<Bandeau />}>
          <BandeauBienvenue />
        </Suspense>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          <Suspense fallback={<Tuile titre="Les annonces" couleur="bg-jaune" lien="/annonces" className="lg:col-span-2"><Chargement /></Tuile>}>
            <ApercuAnnonces />
          </Suspense>
          <Suspense fallback={<Tuile titre="Mon profil" couleur="bg-violet" lien="/profil"><Chargement /></Tuile>}>
            <ApercuProfil />
          </Suspense>
          <Suspense fallback={<Tuile titre="Messagerie" couleur="bg-rouge" lien="/messagerie" fond="bg-lavande"><Chargement /></Tuile>}>
            <ApercuMessagerie />
          </Suspense>
          <Suspense fallback={<Tuile titre="Événements" couleur="bg-caramel" lien="/evenements" fond="bg-rose" className="lg:col-span-2"><Chargement /></Tuile>}>
            <ApercuEvenements />
          </Suspense>
          <Suspense fallback={<Tuile titre="Les campus" couleur="bg-violet-fonce" lien="/campus" className="lg:col-span-3"><Chargement /></Tuile>}>
            <ApercuCampus />
          </Suspense>
        </div>
      </main>
    </>
  );
}

// ——— Le bandeau de bienvenue ———

function Bandeau({ prenom, bonjour, avatar }: { prenom?: string; bonjour?: string; avatar?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-[32px] bg-ciel px-6 py-8 sm:px-10 sm:py-10">
      <div aria-hidden className="absolute -right-10 -top-12 hidden size-48 rounded-full bg-jaune sm:block" />
      <div aria-hidden className="absolute -bottom-10 right-40 hidden size-24 rotate-12 rounded-3xl bg-violet sm:block" />
      <div className="relative flex flex-wrap items-center justify-between gap-6">
        <div className="min-w-0">
          <h1 className="font-titres text-4xl uppercase leading-[0.95] text-blanc sm:text-6xl">
            {bonjour ?? "Bonjour"}
            {prenom ? (
              <>
                {" "}
                <span className="break-words">{prenom}</span>
              </>
            ) : null}
          </h1>
          <p className="mt-2 -rotate-1 font-manuscrit text-3xl text-rouge sm:text-4xl">tout le campus en un coup d&apos;œil.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/annonces/nouvelle"
              className={`inline-flex items-center gap-1 bg-violet px-4 py-2.5 font-titres text-lg uppercase tracking-wide text-noir hover:bg-violet-fonce dark:hover:bg-violet dark:hover:brightness-125 ${focus}`}
            >
              <span aria-hidden>+</span> Publier une annonce
            </Link>
            <Link
              href="/annonces"
              className={`bg-noir px-4 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge ${focus}`}
            >
              Voir les annonces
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
  return (
    <Bandeau
      prenom={profil?.prenom}
      bonjour={salutation()}
      avatar={
        profil ? (
          <Link href="/profil" aria-label="Voir mon profil" className={`hidden shrink-0 rounded-full sm:block ${focus}`}>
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

function Tuile({
  titre,
  couleur,
  lien,
  texteLien = "Voir tout",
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
          {texteLien} <span aria-hidden>→</span>
          <span className="sr-only"> : {titre}</span>
        </Link>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

function Chargement() {
  return <p className="text-noir/60">Chargement…</p>;
}

function Erreur({ quoi }: { quoi: string }) {
  return (
    <p role="alert" className="font-semibold text-rouge">
      {quoi}. Recharge la page dans un instant.
    </p>
  );
}

function Vide({ children }: { children: React.ReactNode }) {
  return <p className="rounded-[20px] border border-dashed border-noir/40 p-5 text-center font-manuscrit text-2xl text-rouge">{children}</p>;
}

// ——— Annonces : les 3 dernières des autres étudiants ———

async function ApercuAnnonces() {
  const { supabase, id: moi } = await exigerConnexion();
  const [{ data, error }, { count }] = await Promise.all([
    supabase
      .from("annonces")
      .select(COLONNES_ANNONCE)
      .eq("cloturee", false)
      .neq("auteur", moi)
      .order("cree_le", { ascending: false })
      .limit(3)
      .overrideTypes<Annonce[], { merge: false }>(),
    supabase.from("annonces").select("id", { count: "exact", head: true }).eq("cloturee", false),
  ]);
  const annonces = data ? await ajouterPhotos(supabase, data) : [];

  return (
    <Tuile titre="Les annonces" couleur="bg-jaune" lien="/annonces" className="lg:col-span-2">
      {count ? (
        <p className="-mt-2 mb-3 text-sm text-noir/70">
          {count} annonce{count > 1 ? "s" : ""} en ligne. Les dernières :
        </p>
      ) : null}
      {error ? (
        <Erreur quoi="Les annonces n'ont pas pu être chargées" />
      ) : annonces.length === 0 ? (
        <Vide>aucune annonce pour l&apos;instant.</Vide>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-3">
          {annonces.map((a) => {
            const auteur = a.profils_publics;
            return (
              <li key={a.id}>
                <Link
                  href={`/profil/${a.auteur}`}
                  className={`flex h-full flex-col rounded-[20px] border-2 border-noir/10 p-4 hover:border-noir ${focus}`}
                >
                  <span className="flex flex-wrap gap-1.5 text-xs font-semibold">
                    <span className={`rounded-full px-2.5 py-0.5 ${COULEUR_TYPE[a.type]}`}>{TYPES_ANNONCE[a.type]}</span>
                    <span className="rounded-full border border-noir px-2.5 py-0.5">{CATEGORIES[a.categorie] ?? a.categorie}</span>
                  </span>
                  <span className="mt-2 line-clamp-2 flex-1 font-titres text-xl uppercase leading-tight">{a.titre}</span>
                  <span className="mt-3 flex items-center gap-2">
                    <Avatar
                      prenom={auteur?.prenom ?? "?"}
                      photo={a.lienPhoto ?? null}
                      personnage={auteur?.personnage ?? (auteur?.photo ? null : "violet")}
                      accessoire={auteur?.accessoire ?? null}
                      className="size-8 text-sm"
                    />
                    <span className="min-w-0 truncate text-sm font-semibold">
                      {auteur?.prenom ?? "un étudiant"}
                      {a.campus && <span className="font-normal text-noir/60"> · {CAMPUS[a.campus]}</span>}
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
      <Tuile titre="Mon profil" couleur="bg-violet" lien="/profil">
        <Erreur quoi="Ton profil n'a pas pu être chargé" />
      </Tuile>
    );
  }
  const { profil, lienPhoto, competences, experiences, annonces } = donnees;
  const etapes = etapesProfil({ ...profil, competences: competences.length, experiences: experiences.length });
  const pourcentage = pourcentageProfil(etapes);
  const aFaire = etapes.filter((e) => !e.faite).slice(0, 2);
  const alternance = ligneAlternance(profil);

  return (
    <Tuile titre="Mon profil" couleur="bg-violet" lien="/profil" texteLien="Voir">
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
              "Formation et campus à compléter"}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <p className="flex justify-between text-sm font-semibold">
          <span>Profil complété</span>
          <span>{pourcentage} %</span>
        </p>
        <div
          role="progressbar"
          aria-label="Profil complété"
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
        <ul className="mt-4 flex flex-wrap gap-1.5 text-xs font-semibold" aria-label="Mes compétences">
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
          {annonces.length
            ? `${annonces.length} annonce${annonces.length > 1 ? "s" : ""} publiée${annonces.length > 1 ? "s" : ""}`
            : "Aucune annonce publiée"}
        </p>
        <Link href="/profil/modifier" className={boutonNoir}>
          Modifier
        </Link>
      </div>
    </Tuile>
  );
}

// ——— Messagerie : compteurs + 3 dernières conversations ———

async function ApercuMessagerie() {
  const { supabase } = await exigerConnexion();
  const { data, error } = await supabase.rpc("mes_conversations");
  const conversations = (data ?? []) as Conversation[];
  const { nonLus, recues, envoyees } = compteursMessagerie(conversations);
  const recentes = conversations.slice(0, 3);

  // Les pdp : liens temporaires vers l'espace privé des photos.
  const chemins = [...new Set(recentes.map((c) => c.photo).filter((c): c is string => !!c))];
  const liens = new Map<string, string>();
  if (chemins.length) {
    const { data: signes } = await supabase.storage.from("photos").createSignedUrls(chemins, 3600);
    for (const l of signes ?? []) if (l.path && l.signedUrl) liens.set(l.path, l.signedUrl);
  }

  return (
    <Tuile titre="Messagerie" couleur="bg-rouge" lien="/messagerie" fond="bg-lavande">
      {error ? (
        <Erreur quoi="Les conversations n'ont pas pu être chargées" />
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-2 text-center">
            <Compteur nombre={nonLus} texte={nonLus > 1 ? "non lus" : "non lu"} couleur="bg-rouge text-white" />
            <Compteur nombre={recues} texte={recues > 1 ? "demandes reçues" : "demande reçue"} couleur="bg-violet-fonce text-white" />
            <Compteur nombre={envoyees} texte="en attente" couleur="bg-jaune text-noir" />
          </ul>
          {recentes.length === 0 ? (
            <p className="mt-4 text-sm text-noir/70">
              Pas encore de conversation. Demande le contact sur une annonce pour en lancer une.
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-2">
              {recentes.map((c) => {
                const etiquette = etiquetteStatut(c);
                return (
                  <li key={c.id}>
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
                          <span className="sr-only"> non lu{c.non_lus > 1 ? "s" : ""}</span>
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
              Répondre à {recues > 1 ? `mes ${recues} demandes` : "ma demande"}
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

  return (
    <Tuile titre="Événements" couleur="bg-caramel" lien="/evenements" fond="bg-rose" className="lg:col-span-2 lg:self-start">
      {error ? (
        <Erreur quoi="Les événements n'ont pas pu être chargés" />
      ) : evenements.length === 0 ? (
        <Vide>aucun événement à venir pour l&apos;instant.</Vide>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-3">
          {evenements.map((e, i) => {
            const { jour, mois } = pastilleDate(e.debut);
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
                    <span className="sr-only">Le {jour} {mois} : </span>
                    <span className="line-clamp-2 font-titres text-lg uppercase leading-tight">{e.titre}</span>
                    <span className="mt-1 block text-xs font-semibold text-noir/70">📍 {nomCampus(e.campus)}</span>
                    {taches > 0 && (
                      <span className="mt-1 inline-block rounded-full bg-rouge px-2 py-0.5 text-[11px] font-semibold text-white">
                        {taches} tâche{taches > 1 ? "s" : ""} à pourvoir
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

  return (
    <Tuile titre="Les campus" couleur="bg-violet-fonce" lien="/campus" className="lg:col-span-3">
      <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0">
        {liste.map(([cle, nom]) => {
          const n = compte.get(cle) ?? 0;
          return (
            <li key={cle} className="w-36 shrink-0 lg:w-auto">
              <Link
                href={`/annonces?campus=${cle}`}
                aria-label={`Campus de ${nom} : ${error ? "voir les annonces" : `${n} annonce${n > 1 ? "s" : ""}`}`}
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
                  <span className="absolute left-2 top-2 rounded-full bg-jaune px-2 py-0.5 text-[11px] font-semibold">Mon campus</span>
                )}
                <span className="absolute bottom-2 left-3 right-2 text-blanc">
                  <span className="block font-titres text-xl uppercase leading-none drop-shadow">{nom}</span>
                  {!error && (
                    <span className="text-xs font-semibold">
                      {n === 0 ? "pas encore d'annonce" : `${n} annonce${n > 1 ? "s" : ""}`}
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
