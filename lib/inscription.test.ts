import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ideesPseudo,
  isNomUtilisateur,
  isPhoneNumber,
  normaliserNomUtilisateur,
  validateInscription,
  validerInfosPrivees,
} from "./inscription.ts";

const valide = { prenom: "Lauriane", nomUtilisateur: "lauriane.p" };

test("accepte une inscription avec seulement le prénom et le nom d'utilisateur", () => {
  assert.equal(validateInscription(valide), null);
});

test("refuse un prénom vide ou fait d'espaces", () => {
  assert.match(validateInscription({ ...valide, prenom: "  " }) ?? "", /prénom/);
});

test("refuse un nom d'utilisateur vide, trop court, trop long ou avec des caractères interdits", () => {
  for (const mauvais of ["", "ab", "a".repeat(21), "lau riane", "lauriane!", "élodie", "x@y"]) {
    assert.match(validateInscription({ ...valide, nomUtilisateur: mauvais }) ?? "", /nom d'utilisateur/, mauvais);
  }
});

test("le nom d'utilisateur est mis en minuscules, espaces autour retirés", () => {
  assert.equal(normaliserNomUtilisateur("  Nina.Photo "), "nina.photo");
  assert.equal(isNomUtilisateur("Nina_92"), true);
});

test("nom, téléphone et adresse sont facultatifs", () => {
  assert.equal(validerInfosPrivees({ nom: "", telephone: "", adresse: "" }), null);
  assert.equal(validerInfosPrivees({ nom: "Peynot", telephone: "06 12 34 56 78", adresse: "12 rue de la Paix" }), null);
});

test("un téléphone rempli doit être valide", () => {
  assert.match(validerInfosPrivees({ nom: "", telephone: "123", adresse: "" }) ?? "", /téléphone/);
});

test("accepte les formats de téléphone français courants", () => {
  assert.equal(isPhoneNumber("0612345678"), true);
  assert.equal(isPhoneNumber("06 12 34 56 78"), true);
  assert.equal(isPhoneNumber("06.12.34.56.78"), true);
  assert.equal(isPhoneNumber("+33 6 12 34 56 78"), true);
});

test("refuse un téléphone invalide", () => {
  assert.equal(isPhoneNumber("1234"), false);
  assert.equal(isPhoneNumber("06 12 34 56"), false);
  assert.equal(isPhoneNumber("abcdefghij"), false);
});

test("idées de pseudo : valides, sans accent, à partir du prénom", () => {
  const idees = ideesPseudo("Élodie-Anne");
  assert.equal(idees.length, 4);
  for (const idee of idees) {
    assert.ok(isNomUtilisateur(idee), idee);
    assert.match(idee, /elodieanne|elodiean/);
  }
});

test("idées de pseudo : un prénom très long tient quand même en 20 caractères", () => {
  for (const idee of ideesPseudo("Maximilienne-Constance", 0, 20)) {
    assert.ok(idee.length <= 20, idee);
    assert.ok(isNomUtilisateur(idee), idee);
  }
});

test("idées de pseudo : rien sans prénom, d'autres idées quand on avance", () => {
  assert.deepEqual(ideesPseudo("  "), []);
  assert.notDeepEqual(ideesPseudo("Nina", 0), ideesPseudo("Nina", 4));
});
