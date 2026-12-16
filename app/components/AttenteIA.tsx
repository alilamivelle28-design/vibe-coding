"use client";

import { useEffect, useState } from "react";
import { useTextes } from "@/lib/i18n/client";

// Pendant que l'IA réfléchit : des blocs gris qui annoncent la réponse, une phrase drôle qui change
// toutes les 2,5 s, et la consigne utile (« tu peux continuer à la main… »).
// Tout est en <span> pour pouvoir se placer dans un <p role="status">. La phrase drôle n'est pas lue
// par les lecteurs d'écran (elle changerait sans arrêt) : seule la consigne l'est.
export default function AttenteIA({ consigne, lignes = 3 }: { consigne: string; lignes?: number }) {
  const phrases = useTextes().attenteIA.phrases;
  // Une première phrase au hasard, pour ne pas toujours voir la même (affiché seulement après un clic).
  const [indice, setIndice] = useState(() => Math.floor(Math.random() * phrases.length));

  useEffect(() => {
    const minuteur = setInterval(() => setIndice((i) => (i + 1) % phrases.length), 2500);
    return () => clearInterval(minuteur);
  }, [phrases.length]);

  const largeurs = ["w-2/3", "w-full", "w-5/6", "w-1/2"];
  return (
    <span className="block">
      <span aria-hidden className="block font-manuscrit text-2xl leading-tight text-violet-fonce">
        {phrases[indice]}
      </span>
      <span aria-hidden className="mt-2 grid gap-2">
        {Array.from({ length: lignes }, (_, i) => (
          <span key={i} className={`block h-3 rounded-full bg-noir/10 motion-safe:animate-pulse ${largeurs[i % largeurs.length]}`} />
        ))}
      </span>
      <span className="mt-2 block text-noir/70">{consigne}</span>
    </span>
  );
}
