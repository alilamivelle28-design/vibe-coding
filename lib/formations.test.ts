import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMATIONS, estFormationDeLaListe } from "./formations.ts";
import { validerProfil } from "./profil.ts";

test("liste les 24 formations du site, sans doublon", () => {
  assert.equal(FORMATIONS.length, 24);
  assert.equal(new Set(FORMATIONS).size, FORMATIONS.length);
});

test("chaque formation de la liste passe les règles du profil (longueur, pas de coordonnées)", () => {
  for (const formation of FORMATIONS) {
    assert.equal(validerProfil({ alternance: false, entreprise: "", poste: "", formation, campus: "", a_propos: "" }), null, formation);
  }
});

test("reconnaît une formation de la liste, pas une saisie libre", () => {
  assert.equal(estFormationDeLaListe("Mastère Vidéo, Motion & Creative Content"), true);
  assert.equal(estFormationDeLaListe("M2 Data"), false);
});
