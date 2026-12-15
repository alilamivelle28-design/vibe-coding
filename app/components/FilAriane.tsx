import Link from "next/link";

export type Etape = { texte: string; href?: string };

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";

// Le fil d'Ariane : « Accueil › Profil › Modifier le profil ». Les niveaux précédents sont des liens
// soulignés (violet ESP) pour revenir en arrière ; la page actuelle est en texte simple.
// Sur téléphone, il reste sur une ligne : le dernier niveau se coupe avec « … » si le chemin est trop long.
export default function FilAriane({ etapes, className = "" }: { etapes: Etape[]; className?: string }) {
  const chemin: Etape[] = [{ texte: "Accueil", href: "/accueil" }, ...etapes];
  return (
    <nav aria-label="Fil d'Ariane" className={className}>
      <ol className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-sm">
        {chemin.map((etape, i) => {
          const derniere = i === chemin.length - 1;
          return (
            <li key={`${i}-${etape.texte}`} className={`flex items-center gap-1.5 ${derniere ? "min-w-0" : "shrink-0"}`}>
              {i > 0 && (
                <span aria-hidden className="text-noir/40">
                  ›
                </span>
              )}
              {derniere || !etape.href ? (
                <span aria-current={derniere ? "page" : undefined} className="truncate font-semibold text-noir">
                  {etape.texte}
                </span>
              ) : (
                <Link
                  href={etape.href}
                  className={`text-violet-fonce underline decoration-violet decoration-2 underline-offset-4 hover:text-rouge hover:decoration-rouge ${focus}`}
                >
                  {etape.texte}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
