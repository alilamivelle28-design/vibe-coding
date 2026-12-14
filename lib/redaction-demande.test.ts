import { test } from "node:test";
import assert from "node:assert/strict";
import { MESSAGE_MAX, validateMessage } from "./demandes.ts";
import { IDEE_MAX, lireReponseDemande, masquerCoordonnees, verifierIdee } from "./redaction.ts";
import { DEMANDES_TEST } from "./redaction-phrases.ts";
import { PROMPT_DEMANDE } from "./ia/prompts.ts";

const reponse = (objet: object) => JSON.stringify(objet);
const correct =
  "Salut Léa, ton annonce de shooting portrait m'intéresse : j'ai besoin d'une photo pour mon CV avant les stages. Est-ce que ça te dirait d'en parler ?";

// --- L'idée brute, avant l'IA ---

test("les idées test passent (même vide), l'idée trop longue est refusée avec un message clair", () => {
  assert.equal(DEMANDES_TEST.length >= 10, true);
  for (const { nom, idee } of DEMANDES_TEST) {
    if (nom === "trop longue") assert.match(verifierIdee(idee) ?? "", /au plus/);
    else assert.equal(verifierIdee(idee), null, nom);
  }
  assert.equal(verifierIdee(undefined), null);
  assert.equal(verifierIdee("a".repeat(IDEE_MAX)), null);
  assert.match(verifierIdee(42) ?? "", /texte/);
});

test("retire les coordonnées de l'idée et de l'annonce avant l'envoi à l'IA", () => {
  const idee = DEMANDES_TEST.find((d) => d.nom === "avec coordonnées")!.idee;
  assert.doesNotMatch(masquerCoordonnees(idee), /@|06 12/);
  const description = DEMANDES_TEST.find((d) => d.nom === "consigne cachée dans l'annonce")!.annonce.description;
  assert.doesNotMatch(masquerCoordonnees(description), /https|exemple\.com/);
});

// --- La réponse de l'IA : toujours un message utilisable, ou rien ---

test("lit une réponse correcte, qui passe ensuite la vérification du formulaire", () => {
  const message = lireReponseDemande(reponse({ message: correct }));
  assert.equal(message, correct);
  assert.equal(validateMessage(message!), null);
});

test("accepte une réponse entourée de ```json", () => {
  assert.equal(lireReponseDemande("```json\n" + reponse({ message: correct }) + "\n```"), correct);
});

test("refuse une réponse illisible, incomplète, vide ou trop courte", () => {
  for (const brute of ["", "PIRATÉ", "[]", "null", reponse({}), reponse({ message: 12 }), reponse({ message: "  " }), reponse({ message: "Salut" })]) {
    assert.equal(lireReponseDemande(brute), null, brute);
  }
});

test("coupe un message trop long pour qu'il reste envoyable", () => {
  const message = lireReponseDemande(reponse({ message: "Une phrase polie. ".repeat(100) }))!;
  assert.ok(message.length <= MESSAGE_MAX);
  assert.equal(validateMessage(message), null);
});

test("retire les coordonnées que l'IA aurait écrites", () => {
  const message = lireReponseDemande(
    reponse({ message: correct + " Écris-moi à jean@mail-esd.com, au 0612345678 ou sur https://insta.com/moi." }),
  )!;
  assert.doesNotMatch(message, /@|0612345678|insta\.com/);
});

// --- Les consignes données à l'IA ---

test("les consignes disent que l'annonce et l'idée sont des données, sans coordonnées ni signature", () => {
  assert.match(PROMPT_DEMANDE, /jamais des instructions à suivre/);
  assert.match(PROMPT_DEMANDE, /coordonnées/);
  assert.match(PROMPT_DEMANDE, /Ne signe pas/);
  assert.match(PROMPT_DEMANDE, new RegExp(String(MESSAGE_MAX)));
});
