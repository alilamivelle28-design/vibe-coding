// Les langues du site. Le français reste la langue par défaut.
// La langue choisie est gardée dans un cookie ; les adresses des pages ne changent pas
// (le proxy envoie /annonces vers /fr/annonces, /en/annonces ou /es/annonces sans le montrer).
export const LANGUES = ["fr", "en", "es"] as const;
export type Langue = (typeof LANGUES)[number];
export const LANGUE_PAR_DEFAUT: Langue = "fr";
export const COOKIE_LANGUE = "langue";

export const NOMS_LANGUES: Record<Langue, string> = { fr: "Français", en: "English", es: "Español" };

// Pour les dates et les heures (Intl.DateTimeFormat).
export const LOCALES: Record<Langue, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES" };

export function estLangue(valeur: unknown): valeur is Langue {
  return typeof valeur === "string" && (LANGUES as readonly string[]).includes(valeur);
}

// La langue à utiliser à partir du cookie : le français si le cookie est absent ou inconnu.
export function langueDuCookie(valeur: string | undefined): Langue {
  return estLangue(valeur) ? valeur : LANGUE_PAR_DEFAUT;
}

// Les chemins que le proxy ne touche pas : les routes d'API et de connexion, et ceux qui ont déjà une langue.
export function cheminSansLangue(chemin: string): boolean {
  if (chemin === "/api" || chemin.startsWith("/api/")) return false;
  if (chemin === "/auth" || chemin.startsWith("/auth/")) return false;
  const premier = chemin.split("/")[1];
  return !estLangue(premier);
}

// /annonces + "en" → /en/annonces ; / + "fr" → /fr
export function cheminAvecLangue(chemin: string, langue: Langue): string {
  return chemin === "/" ? `/${langue}` : `/${langue}${chemin}`;
}
