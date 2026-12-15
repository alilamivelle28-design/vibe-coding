import fr, { type Dictionnaire } from "./dictionnaires/fr";
import en from "./dictionnaires/en";
import es from "./dictionnaires/es";
import type { Langue } from "./langues";

export type { Dictionnaire };

export const DICTIONNAIRES: Record<Langue, Dictionnaire> = { fr, en, es };

// Traduit un message d'erreur venu de lib/ (écrit en français). S'il manque, on garde le français.
export function traduireErreur(t: Dictionnaire, message: string): string {
  return t.erreurs[message] ?? message;
}
