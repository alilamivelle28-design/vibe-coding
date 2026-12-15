import Image from "next/image";
import logoEsp from "@/public/logo-esp.png";

// Logo du site : celui de l'école (ESP) à côté du nom « Entraide ».
// Le logo ESP est le fichier officiel récupéré sur espub.org, sans retouche.
export default function Logo() {
  return (
    <span className="flex items-center gap-3">
      <Image src={logoEsp} alt="ESP" priority className="h-6 w-auto sm:h-7 dark:invert" />
      <span aria-hidden className="h-7 w-px bg-noir/30 sm:h-8" />
      <span className="font-titres text-2xl uppercase tracking-wide">
        Entraide<span className="text-rouge">.</span>
      </span>
    </span>
  );
}
