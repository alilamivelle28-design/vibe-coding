"use client";

import { createContext, useContext } from "react";
import { LANGUE_PAR_DEFAUT, type Langue } from "./langues";
import { DICTIONNAIRES, type Dictionnaire } from "./textes";

const ContexteLangue = createContext<Langue>(LANGUE_PAR_DEFAUT);

// Placé dans le layout : donne la langue de la page aux composants client.
export function FournisseurLangue({ langue, children }: { langue: Langue; children: React.ReactNode }) {
  return <ContexteLangue.Provider value={langue}>{children}</ContexteLangue.Provider>;
}

export function useLangue(): Langue {
  return useContext(ContexteLangue);
}

// Les textes de l'interface dans la langue de la page, pour les composants client.
export function useTextes(): Dictionnaire {
  return DICTIONNAIRES[useContext(ContexteLangue)];
}
