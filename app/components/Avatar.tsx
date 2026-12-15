import { initiales, PERSONNAGES, type Accessoire, type Personnage as CouleurPersonnage } from "@/lib/profil";

const TRAIT = "#0a0a0a";
const OR = "#f5c542";

// Un petit chat-alien dessiné au trait noir épais : deux antennes, grandes oreilles, très grands yeux brillants,
// rayures sur le front, joues roses, trois moustaches de chaque côté. Couleur au choix, accessoire facultatif.
export function Personnage({
  couleur,
  accessoire,
  className,
}: {
  couleur: CouleurPersonnage;
  accessoire?: Accessoire | null;
  className?: string;
}) {
  const { corps, rayures, joues, fond } = PERSONNAGES[couleur];
  const trait = { stroke: TRAIT, strokeWidth: 4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const chapeau = accessoire === "chapeau";
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={className}>
      <rect width="120" height="120" fill={fond} />
      {/* petit corps et pattes */}
      <path d="M45 84 C44 96 45 104 47 109 L53 109 L55 102 L65 102 L67 109 L73 109 C75 104 76 96 75 84 Z" fill={corps} {...trait} />
      {/* antennes (cachées par le chapeau de sorcier) */}
      {!chapeau && (
        <g>
          <path d="M49 34 C48 26 45 20 44 13" fill="none" stroke={TRAIT} strokeWidth="10" strokeLinecap="round" />
          <path d="M49 34 C48 26 45 20 44 13" fill="none" stroke={corps} strokeWidth="4" strokeLinecap="round" />
          <path d="M71 34 C72 26 75 20 76 13" fill="none" stroke={TRAIT} strokeWidth="10" strokeLinecap="round" />
          <path d="M71 34 C72 26 75 20 76 13" fill="none" stroke={corps} strokeWidth="4" strokeLinecap="round" />
          <circle cx="44" cy="12" r="5.5" fill={corps} {...trait} strokeWidth="3.5" />
          <circle cx="76" cy="12" r="5.5" fill={corps} {...trait} strokeWidth="3.5" />
        </g>
      )}
      {/* oreilles */}
      <path d="M22 50 C19 38 18 27 21 19 C30 23 38 28 45 34 Z" fill={corps} {...trait} />
      <path d="M98 50 C101 38 102 27 99 19 C90 23 82 28 75 34 Z" fill={corps} {...trait} />
      {/* tête, plus large que haute, au contour un peu irrégulier */}
      <path
        d="M60 31 C77 30 92 33 98 45 C104 57 103 74 95 83 C86 92 72 92 60 91 C47 92 33 92 25 83 C16 74 16 57 22 46 C28 34 43 31 60 31 Z"
        fill={corps}
        {...trait}
      />
      {/* rayures sur le front */}
      <g stroke={rayures} strokeWidth="4" strokeLinecap="round">
        <path d="M53 36 L52 45" />
        <path d="M60 35 L60 45" />
        <path d="M67 36 L68 45" />
      </g>
      {/* très grands yeux brillants */}
      <ellipse cx="41" cy="67" rx="15" ry="14.5" fill={TRAIT} />
      <ellipse cx="79" cy="67" rx="15" ry="14.5" fill={TRAIT} />
      <circle cx="46" cy="61" r="5.5" fill="#fff" />
      <circle cx="84" cy="61" r="5.5" fill="#fff" />
      <circle cx="35" cy="74" r="2.5" fill="#fff" />
      <circle cx="73" cy="74" r="2.5" fill="#fff" />
      {/* joues */}
      <ellipse cx="26" cy="82" rx="6" ry="3.5" fill={joues} />
      <ellipse cx="94" cy="82" rx="6" ry="3.5" fill={joues} />
      {/* moustaches, trois de chaque côté */}
      <g stroke={TRAIT} strokeWidth="3" strokeLinecap="round">
        <path d="M20 64 L3 59" />
        <path d="M19 71 L2 71" />
        <path d="M20 78 L4 83" />
        <path d="M100 64 L117 59" />
        <path d="M101 71 L118 71" />
        <path d="M100 78 L116 83" />
      </g>
      {accessoire && <DessinAccessoire accessoire={accessoire} trait={trait} />}
    </svg>
  );
}

function DessinAccessoire({
  accessoire,
  trait,
}: {
  accessoire: Accessoire;
  trait: { stroke: string; strokeWidth: number; strokeLinejoin: "round"; strokeLinecap: "round" };
}) {
  switch (accessoire) {
    case "couronne":
      return (
        <g>
          <path d="M47 33 L45 17 L53 24 L60 13 L67 24 L75 17 L73 33 Z" fill={OR} {...trait} strokeWidth="3.5" />
          <circle cx="60" cy="27" r="2.5" fill="#e3001b" />
        </g>
      );
    case "baguette":
      return (
        <g>
          <path d="M78 104 L104 82" stroke={TRAIT} strokeWidth="7" strokeLinecap="round" />
          <path d="M78 104 L104 82" stroke="#9465cd" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M106 70 L109 77 L117 78 L111 83 L113 91 L106 87 L99 91 L101 83 L95 78 L103 77 Z"
            fill={OR}
            {...trait}
            strokeWidth="3"
          />
        </g>
      );
    case "chapeau":
      return (
        <g>
          <path d="M40 38 C52 28 60 14 70 2 C72 14 76 26 82 38 Z" fill="#1f1f1f" {...trait} strokeWidth="3.5" />
          <path d="M30 40 C45 33 75 33 90 40 C75 46 45 46 30 40 Z" fill="#1f1f1f" {...trait} strokeWidth="3.5" />
          <path d="M60 20 L61.5 24 L66 24 L62.5 27 L64 31 L60 28.5 L56 31 L57.5 27 L54 24 L58.5 24 Z" fill={OR} />
        </g>
      );
    case "lunettes":
      return (
        <g fill="none" stroke={TRAIT} strokeWidth="3.5">
          <circle cx="41" cy="67" r="18" />
          <circle cx="79" cy="67" r="18" />
          <path d="M59 64 Q60 61 61 64" />
          <path d="M23 64 L20 60" />
          <path d="M97 64 L100 60" />
        </g>
      );
    case "noeud":
      return (
        <g>
          <path d="M84 32 L72 24 L74 40 Z" fill="#e3001b" {...trait} strokeWidth="3" />
          <path d="M84 32 L96 24 L94 40 Z" fill="#e3001b" {...trait} strokeWidth="3" />
          <circle cx="84" cy="32" r="4" fill="#e3001b" {...trait} strokeWidth="3" />
        </g>
      );
    case "fleur":
      return (
        <g>
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={angle}
              cx="30"
              cy="25"
              rx="5"
              ry="8"
              fill="#fff"
              stroke={TRAIT}
              strokeWidth="2.5"
              transform={`rotate(${angle} 30 33)`}
            />
          ))}
          <circle cx="30" cy="33" r="4.5" fill={OR} stroke={TRAIT} strokeWidth="2.5" />
        </g>
      );
  }
}

// L'image du profil : la photo si la personne en a mis une, sinon son personnage, sinon ses initiales.
export default function Avatar({
  prenom,
  photo,
  personnage,
  accessoire,
  className = "",
}: {
  prenom: string;
  photo?: string | null; // lien temporaire vers la photo (espace privé)
  personnage?: CouleurPersonnage | null;
  accessoire?: Accessoire | null;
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
        <Personnage couleur={personnage} accessoire={accessoire} className="size-full" />
      </span>
    );
  }
  return (
    <span aria-hidden className={`${forme} bg-lavande font-titres text-violet-fonce`}>
      {initiales(prenom)}
    </span>
  );
}
