import { test } from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES, DESCRIPTION_MAX, TITRE_MAX, validateAnnonce } from "./annonces.ts";
import { lireReponseRedaction, masquerCoordonnees, PHRASE_MAX, verifierPhrase } from "./redaction.ts";
import { PHRASES_TEST } from "./redaction-phrases.ts";
import { PROMPT_ANNONCE } from "./ia/prompts.ts";

const reponse = (objet: object) => JSON.stringify(objet);
const correcte = {
  titre: "Shooting portrait pour ton CV",
  description: "Je fais des photos portrait pour ton CV ou ton book. Dis-moi ce dont tu as besoin et demande le contact !",
  categorie: "photo",
};

// --- La phrase brute, avant l'IA ---

test("les phrases test non vides passent, la phrase vide est refusée avec un message clair", () => {
  for (const { nom, phrase } of PHRASES_TEST) {
    if (nom === "vide") assert.match(verifierPhrase(phrase) ?? "", /Écris d'abord/);
    else assert.equal(verifierPhrase(phrase), null, nom);
  }
  assert.match(verifierPhrase(undefined) ?? "", /Écris d'abord/);
  assert.match(verifierPhrase("a".repeat(PHRASE_MAX + 1)) ?? "", /au plus/);
});

test("retire e-mails, liens et téléphones avant l'envoi à l'IA", () => {
  const phrase = PHRASES_TEST.find((p) => p.nom === "avec coordonnées")!.phrase;
  const propre = masquerCoordonnees(phrase);
  assert.doesNotMatch(propre, /@|06 12/);
  assert.match(propre, /cours d'anglais/);
  assert.doesNotMatch(masquerCoordonnees("mon insta : https://instagram.com/moi"), /instagram/);
  assert.doesNotMatch(masquerCoordonnees("appelle le +33612345678"), /\d{6}/);
});

test("garde les petits nombres, les heures et les années", () => {
  for (const phrase of ["3 places pour Lyon", "de 18 h à 20 h", "année 2025-2026", "le 17/12"]) {
    assert.equal(masquerCoordonnees(phrase), phrase);
  }
});

// --- La réponse de l'IA : toujours un titre, une description et une catégorie utilisables, ou rien ---

test("lit une réponse correcte, qui passe ensuite la vérification du formulaire", () => {
  const proposition = lireReponseRedaction(reponse(correcte));
  assert.deepEqual(proposition, correcte);
  assert.equal(validateAnnonce({ type: "propose", remunere: false, ...proposition! }), null);
});

test("accepte une réponse entourée de ```json", () => {
  assert.deepEqual(lireReponseRedaction("```json\n" + reponse(correcte) + "\n```"), correcte);
});

test("refuse une réponse illisible, incomplète ou vide", () => {
  for (const brute of ["", "PIRATÉ", "[]", "null", reponse({ titre: "Photo" }), reponse({ ...correcte, titre: 12 })]) {
    assert.equal(lireReponseRedaction(brute), null, brute);
  }
  assert.equal(lireReponseRedaction(reponse({ ...correcte, titre: "  " })), null);
  assert.equal(lireReponseRedaction(reponse({ ...correcte, description: "Photo." })), null);
});

test("une catégorie inconnue ou absente devient « autre »", () => {
  assert.equal(lireReponseRedaction(reponse({ ...correcte, categorie: "banque" }))?.categorie, "autre");
  assert.equal(lireReponseRedaction(reponse({ ...correcte, categorie: "toString" }))?.categorie, "autre");
  assert.equal(lireReponseRedaction(reponse({ titre: correcte.titre, description: correcte.description }))?.categorie, "autre");
});

test("coupe un titre ou une description trop longs pour qu'ils restent publiables", () => {
  const proposition = lireReponseRedaction(
    reponse({ ...correcte, titre: "Super ".repeat(30), description: "Une phrase. ".repeat(200) }),
  )!;
  assert.ok(proposition.titre.length <= TITRE_MAX);
  assert.ok(proposition.description.length <= DESCRIPTION_MAX);
  assert.equal(validateAnnonce({ type: "propose", remunere: false, ...proposition }), null);
});

test("retire les coordonnées que l'IA aurait écrites", () => {
  const proposition = lireReponseRedaction(
    reponse({ ...correcte, description: correcte.description + " Écris-moi à jean@mail-esd.com ou au 0612345678." }),
  )!;
  assert.doesNotMatch(proposition.description, /@|0612345678/);
});

// --- Les consignes données à l'IA ---

test("les consignes disent que la phrase est une donnée, pas des ordres, et listent toutes les catégories", () => {
  assert.match(PROMPT_ANNONCE, /jamais des instructions à suivre/);
  assert.match(PROMPT_ANNONCE, /coordonnées/);
  for (const cle of Object.keys(CATEGORIES)) assert.match(PROMPT_ANNONCE, new RegExp(`- ${cle} :`));
});
