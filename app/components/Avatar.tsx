import { initiales, PERSONNAGES, type Personnage as CouleurPersonnage } from "@/lib/profil";

// Un petit personnage dessiné au trait noir (grands yeux, joues roses, antenne, moustaches), dans une couleur du site.
export function Personnage({ couleur, className }: { couleur: CouleurPersonnage; className?: string }) {
  const { corps, joues, fond } = PERSONNAGES[couleur];
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={className}>
      <rect width="120" height="120" fill={fond} />
      {/* antenne */}
      <path d="M60 34 C58 26 64 22 60 16" fill="none" stroke="#0a0a0a" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="14" r="5" fill={corps} stroke="#0a0a0a" strokeWidth="3" />
      {/* oreilles */}
      <path d="M28 46 L30 22 L48 36 Z" fill={corps} stroke="#0a0a0a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M92 46 L90 22 L72 36 Z" fill={corps} stroke="#0a0a0a" strokeWidth="3" strokeLinejoin="round" />
      {/* pieds */}
      <ellipse cx="46" cy="104" rx="9" ry="6" fill={corps} stroke="#0a0a0a" strokeWidth="3" />
      <ellipse cx="74" cy="104" rx="9" ry="6" fill={corps} stroke="#0a0a0a" strokeWidth="3" />
      {/* tête et corps */}
      <path
        d="M60 32 C86 32 100 46 100 66 C100 88 84 100 60 100 C36 100 20 88 20 66 C20 46 34 32 60 32 Z"
        fill={corps}
        stroke="#0a0a0a"
        strokeWidth="3"
      />
      {/* yeux */}
      <circle cx="44" cy="64" r="11" fill="#0a0a0a" />
      <circle cx="76" cy="64" r="11" fill="#0a0a0a" />
      <circle cx="48" cy="59" r="4" fill="#fff" />
      <circle cx="80" cy="59" r="4" fill="#fff" />
      <circle cx="41" cy="69" r="1.8" fill="#fff" />
      <circle cx="73" cy="69" r="1.8" fill="#fff" />
      {/* joues */}
      <ellipse cx="31" cy="80" rx="7" ry="4" fill={joues} />
      <ellipse cx="89" cy="80" rx="7" ry="4" fill={joues} />
      {/* bouche */}
      <path d="M54 80 Q57 84 60 80 Q63 84 66 80" fill="none" stroke="#0a0a0a" strokeWidth="2.5" strokeLinecap="round" />
      {/* moustaches */}
      <g stroke="#0a0a0a" strokeWidth="2.5" strokeLinecap="round">
        <path d="M22 72 L6 68" />
        <path d="M22 78 L7 82" />
        <path d="M98 72 L114 68" />
        <path d="M98 78 L113 82" />
      </g>
    </svg>
  );
}

// L'image du profil : la photo si la personne en a mis une, sinon son personnage, sinon ses initiales.
export default function Avatar({
  prenom,
  photo,
  personnage,
  className = "",
}: {
  prenom: string;
  photo?: string | null; // lien temporaire vers la photo (espace privé)
  personnage?: CouleurPersonnage | null;
  className?: string;
}) {
  const forme = `grid shrink-0 place-items-center overflow-hidden rounded-full ${className}`;
  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- lien temporaire Supabase, pas d'optimisation d'image
      <img src={photo} alt={`Photo de ${prenom}`} className={`${forme} object-cover`} />
    );
  }
  if (personnage && personnage in PERSONNAGES) {
    return (
      <span role="img" aria-label={`Personnage de ${prenom}`} className={forme}>
        <Personnage couleur={personnage} className="size-full" />
      </span>
    );
  }
  return (
    <span aria-hidden className={`${forme} bg-lavande font-titres text-violet-fonce`}>
      {initiales(prenom)}
    </span>
  );
}
