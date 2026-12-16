import { Suspense } from "react";
import Link from "next/link";
import FilAriane, { type Etape } from "./FilAriane";
import Logo from "./Logo";
import MenuCompte from "./MenuCompte";
import { totalNonLus, type Conversation } from "@/lib/messagerie";
import { createClient } from "@/lib/supabase/server";
import { textes } from "@/lib/i18n/serveur";
import ChoixLangue from "./ChoixLangue";
import MenuMobile from "./MenuMobile";

// Deuxième ligne : le reste du menu. « Mon profil » est seulement dans le menu du compte (l'icône).
// Favoris et Messagerie sont des icônes en haut, entre « Publier » et le compte (voir Raccourcis).
const liens = [
  { href: "/annonces", cle: "annonces" },
  { href: "/campus", cle: "campus" },
  { href: "/evenements", cle: "evenements" },
  { href: "/classement", cle: "classement" },
] as const;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";
const rond = `relative grid size-11 place-items-center rounded-full bg-lavande text-violet-fonce hover:bg-violet hover:text-noir ${focus}`;

// En-tête des pages réservées aux étudiants connectés.
// Ligne 1 : logo à gauche, « + Publier » et le menu du compte à droite.
// Ligne 2 : le reste du menu ; sur téléphone, il se déroule depuis un bouton « Menu ».
// Ligne 3 (si `chemin`) : le fil d'Ariane, qui commence toujours par « Accueil » (le logo y mène aussi).
export default async function EnTete({ chemin, fil }: { chemin?: Etape[]; fil?: React.ReactNode }) {
  const t = (await textes()).entete;
  return (
    <header className="mx-auto w-full max-w-6xl px-5 pt-5 pb-3">
      <div className="flex items-center justify-between gap-3">
        <Link href="/accueil" aria-label={t.retourAccueil} className={focus}>
          <Logo />
        </Link>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ChoixLangue className="hidden md:flex" />
          <Link
            href="/annonces/nouvelle"
            aria-label={t.publierUneAnnonce}
            className={`inline-flex items-center gap-1 whitespace-nowrap bg-violet px-3 py-2 font-titres text-base uppercase tracking-wide text-noir hover:bg-violet-fonce dark:hover:bg-violet dark:hover:brightness-125 sm:px-4 sm:text-lg ${focus}`}
          >
            <span aria-hidden>+</span> {t.publier}
          </Link>
          {/* Ordinateur : les icônes Favoris et Messagerie ici ; téléphone : à côté du bouton « Menu ». */}
          <Raccourcis className="hidden md:flex" />
          <MenuCompte
            pastilleMenu={
              <Suspense fallback={null}>
                <PastilleDemandes enClair />
              </Suspense>
            }
          >
            <Suspense fallback={null}>
              <PastilleDemandes />
            </Suspense>
          </MenuCompte>
        </div>
      </div>
      {/* Ordinateur et tablette : le menu sur une ligne. */}
      <nav aria-label={t.menuPrincipal} className="mt-3 hidden md:block">
        <ul className="flex gap-5 whitespace-nowrap text-sm font-semibold uppercase tracking-wide">
          {liens.map((lien) => (
            <li key={lien.href}>
              <Link href={lien.href} className={`inline-flex items-center gap-1.5 py-1 hover:text-rouge ${focus}`}>
                {t.liens[lien.cle]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {/* Téléphone : un bouton « Menu » qui déroule la même liste. */}
      <MenuMobile aCote={<Raccourcis className="flex md:hidden" />}>
        <nav aria-label={t.menuPrincipal}>
          <ul className="text-sm font-semibold uppercase tracking-wide">
            {liens.map((lien) => (
              <li key={lien.href} className="border-t border-noir/15 first:border-t-0">
                <Link
                  href={lien.href}
                  className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-gris focus-visible:bg-gris focus-visible:outline-none"
                >
                  {t.liens[lien.cle]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </MenuMobile>
      {chemin && <FilAriane etapes={chemin} className="mt-3" />}
      {fil && <div className="mt-3">{fil}</div>}
    </header>
  );
}

// Nombre de demandes reçues en attente de réponse (la base ne compte que les miennes).
// Sur l'icône du compte : un chiffre. Dans le menu ouvert (`enClair`) : « 1 reçue ».
async function PastilleDemandes({ enClair = false }: { enClair?: boolean }) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("demandes")
    .select("id", { count: "exact", head: true })
    .eq("statut", "en_attente");
  if (!count) return null;
  const t = (await textes()).entete;

  if (enClair) {
    return (
      <span className="shrink-0 rounded-full bg-rouge px-2 py-0.5 text-xs normal-case tracking-normal text-white">
        {t.demandesRecues(count)}
      </span>
    );
  }

  return (
    <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-rouge px-1.5 text-xs leading-5 text-white">
      {count}
      <span className="sr-only">{t.demandesEnAttente(count)}</span>
    </span>
  );
}

// Les deux icônes rondes : le cœur (Mes favoris) et la bulle (Messagerie, avec le nombre de non-lus).
async function Raccourcis({ className = "" }: { className?: string }) {
  const t = (await textes()).entete;
  return (
    <div className={`items-center gap-2 sm:gap-3 ${className}`}>
      <Link href="/favoris" aria-label={t.favoris} title={t.favoris} className={rond}>
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="size-5">
          <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z" />
        </svg>
      </Link>
      <Link href="/messagerie" title={t.liens.messagerie} className={rond}>
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="size-5">
          <path d="M4 5.5h16v10H9.5L5 19.5v-4H4z" />
        </svg>
        <span className="sr-only">{t.liens.messagerie}</span>
        <Suspense fallback={null}>
          <PastilleMessages />
        </Suspense>
      </Link>
    </div>
  );
}

// Nombre de messages reçus non lus, toutes conversations confondues (la base ne compte que les miennes).
async function PastilleMessages() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("mes_conversations");
  const total = totalNonLus((data ?? []) as Conversation[]);
  if (!total) return null;
  const t = (await textes()).entete;

  return (
    <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-rouge px-1.5 text-xs leading-5 text-white">
      {total}
      <span className="sr-only">{t.messagesNonLus(total)}</span>
    </span>
  );
}
