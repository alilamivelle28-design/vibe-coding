import { Suspense } from "react";
import Link from "next/link";
import FilAriane, { type Etape } from "./FilAriane";
import Logo from "./Logo";
import MenuCompte from "./MenuCompte";
import { totalNonLus, type Conversation } from "@/lib/messagerie";
import { createClient } from "@/lib/supabase/server";

// Deuxième ligne : le reste du menu. « Mon profil » est seulement dans le menu du compte (l'icône).
const liens = [
  { href: "/annonces", texte: "Annonces" },
  { href: "/campus", texte: "Campus" },
  { href: "/evenements", texte: "Événements" },
  { href: "/messagerie", texte: "Messagerie" },
] as const;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";

// En-tête des pages réservées aux étudiants connectés.
// Ligne 1 : logo à gauche, « + Publier » et le menu du compte à droite.
// Ligne 2 : le reste du menu, qui défile de côté sur un petit écran.
// Ligne 3 (si `chemin`) : le fil d'Ariane, qui commence toujours par « Accueil » (le logo y mène aussi).
export default function EnTete({ chemin, fil }: { chemin?: Etape[]; fil?: React.ReactNode }) {
  return (
    <header className="mx-auto w-full max-w-6xl px-5 pt-5 pb-3">
      <div className="flex items-center justify-between gap-3">
        <Link href="/accueil" aria-label="Entraide, retour à l'accueil" className={focus}>
          <Logo />
        </Link>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/annonces/nouvelle"
            aria-label="Publier une annonce"
            className={`inline-flex items-center gap-1 whitespace-nowrap bg-violet px-3 py-2 font-titres text-base uppercase tracking-wide text-noir hover:bg-violet-fonce dark:hover:bg-violet dark:hover:brightness-125 sm:px-4 sm:text-lg ${focus}`}
          >
            <span aria-hidden>+</span> Publier
          </Link>
          <MenuCompte>
            <Suspense fallback={null}>
              <PastilleDemandes />
            </Suspense>
          </MenuCompte>
        </div>
      </div>
      <nav aria-label="Menu principal" className="-mx-5 mt-3 overflow-x-auto px-5">
        <ul className="flex gap-5 whitespace-nowrap text-sm font-semibold uppercase tracking-wide">
          {liens.map((lien) => (
            <li key={lien.href}>
              <Link href={lien.href} className={`inline-flex items-center gap-1.5 py-1 hover:text-rouge ${focus}`}>
                {lien.texte}
                {lien.href === "/messagerie" && (
                  <Suspense fallback={null}>
                    <PastilleMessages />
                  </Suspense>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {chemin && <FilAriane etapes={chemin} className="mt-3" />}
      {fil && <div className="mt-3">{fil}</div>}
    </header>
  );
}

// Nombre de demandes reçues en attente de réponse (la base ne compte que les miennes).
async function PastilleDemandes() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("demandes")
    .select("id", { count: "exact", head: true })
    .eq("statut", "en_attente");
  if (!count) return null;

  return (
    <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-rouge px-1.5 text-xs leading-5 text-white">
      {count}
      <span className="sr-only">, demande{count > 1 ? "s" : ""} en attente</span>
    </span>
  );
}

// Nombre de messages reçus non lus, toutes conversations confondues (la base ne compte que les miennes).
async function PastilleMessages() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("mes_conversations");
  const total = totalNonLus((data ?? []) as Conversation[]);
  if (!total) return null;

  return (
    <span className="grid min-w-5 place-items-center rounded-full bg-rouge px-1.5 text-xs leading-5 tracking-normal text-white">
      {total}
      <span className="sr-only"> message{total > 1 ? "s" : ""} non lu{total > 1 ? "s" : ""}</span>
    </span>
  );
}
