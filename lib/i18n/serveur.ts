import "server-only";
import { langue as langueDeLaPage } from "next/root-params";
import { estLangue, LANGUE_PAR_DEFAUT, type Langue } from "./langues";
import { DICTIONNAIRES, type Dictionnaire } from "./textes";

// La langue de la page affichée (le segment [langue] ajouté par le proxy).
export async function langueActuelle(): Promise<Langue> {
  const valeur = await langueDeLaPage();
  return estLangue(valeur) ? valeur : LANGUE_PAR_DEFAUT;
}

// Les textes de l'interface dans la langue de la page, pour les composants serveur.
export async function textes(): Promise<Dictionnaire> {
  return DICTIONNAIRES[await langueActuelle()];
}
