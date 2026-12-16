import { test } from "node:test";
import assert from "node:assert/strict";
import {
  basculerMot,
  calculerGain,
  classerCampus,
  meilleurDuCampus,
  COMMENTAIRE_MAX,
  contientMot,
  estCritere,
  estEtoiles,
  formaterMoyenne,
  nettoyerCommentaire,
  tonDesEtoiles,
} from "./notes.ts";

test("les étoiles vont de 1 à 5, entières", () => {
  assert.ok(estEtoiles(1));
  assert.ok(estEtoiles(5));
  assert.ok(!estEtoiles(0));
  assert.ok(!estEtoiles(6));
  assert.ok(!estEtoiles(4.5));
  assert.ok(!estEtoiles("5"));
});

test("seuls deux classements existent", () => {
  assert.ok(estCritere("notes"));
  assert.ok(estCritere("missions"));
  assert.ok(!estCritere("argent"));
  assert.ok(!estCritere(undefined));
});

test("les mots proposés suivent les étoiles", () => {
  assert.equal(tonDesEtoiles(5), "bien");
  assert.equal(tonDesEtoiles(4), "bien");
  assert.equal(tonDesEtoiles(3), "moyen");
  assert.equal(tonDesEtoiles(2), "mal");
  assert.equal(tonDesEtoiles(1), "mal");
});

test("un mot proposé s'ajoute, puis s'enlève au 2e clic", () => {
  assert.equal(basculerMot("", "Ponctuel"), "Ponctuel");
  assert.equal(basculerMot("Ponctuel", "Sympa"), "Ponctuel, Sympa");
  assert.equal(basculerMot("Ponctuel, Sympa", "ponctuel"), "Sympa");
  assert.ok(contientMot("Ponctuel, Sympa", "sympa"));
  assert.ok(!contientMot("Ponctuel, Sympa", "Pro"));
});

test("un mot proposé ne fait jamais dépasser la limite", () => {
  const long = "a".repeat(COMMENTAIRE_MAX - 3);
  assert.equal(basculerMot(long, "Sympa"), long);
});

test("un commentaire vide n'est pas envoyé", () => {
  assert.equal(nettoyerCommentaire("   "), null);
  assert.equal(nettoyerCommentaire("  Top  "), "Top");
  assert.equal(nettoyerCommentaire("a".repeat(200))?.length, COMMENTAIRE_MAX);
});

test("la moyenne s'écrit avec une décimale, dans la langue du site", () => {
  assert.equal(formaterMoyenne(4.666), "4,7");
  assert.equal(formaterMoyenne("4.0", "en-GB"), "4.0");
  assert.equal(formaterMoyenne(null), "–");
});

const ligne = (prenom: string, nb_missions: number, moyenne: number | null, nb_notes: number) => ({
  rang: 1, id: prenom, prenom, personnage: null, accessoire: null, photo: null, campus: null, moyenne, nb_notes, nb_missions,
});

test("la meilleure personne d'un campus : la mieux notée (3 notes min.), sinon la plus active", () => {
  assert.equal(meilleurDuCampus([ligne("Tom", 5, 4.0, 5), ligne("Inès", 3, 4.8, 3)])?.prenom, "Inès");
  assert.equal(meilleurDuCampus([ligne("Tom", 5, 5, 2), ligne("Inès", 1, 5, 1)])?.prenom, "Tom");
  assert.equal(meilleurDuCampus([]), null);
});

test("les campus sont classés par missions, puis par moyenne ; un campus sans mission n'apparaît pas", () => {
  const top = classerCampus([
    ["paris", [ligne("Inès", 4, 4.75, 4), ligne("Malik", 2, 5, 2)]],
    ["lyon", [ligne("Yasmine", 3, 4.33, 3), ligne("Hugo", 3, null, 0)]],
    ["nantes", []],
  ]);
  assert.deepEqual(top.map((c) => c.campus), ["paris", "lyon"]);
  assert.equal(top[0].missions, 6);
  assert.equal(top[0].moyenne, 4.8);
  assert.equal(top[0].meilleur.prenom, "Inès");
  assert.equal(top[1].moyenne, 4.3);
});

test("calculerGain : première mission, badge pas encore là, place au campus", () => {
  const top = [
    { id: "a", nb_missions: 5 },
    { id: "b", nb_missions: 2 },
    { id: "moi", nb_missions: 1 },
  ];
  assert.deepEqual(calculerGain(0, 1, top, "moi"), { avant: 0, apres: 1, restant: 2, dejaBadge: false, rangApres: 2, rangAvant: 3 });
});

test("calculerGain : la mission qui donne le badge, puis badge déjà en poche, sans campus", () => {
  assert.equal(calculerGain(2, 4, [], "moi").restant, 0);
  assert.equal(calculerGain(2, 4, [], "moi").dejaBadge, false);
  assert.equal(calculerGain(3, 4, null, "moi").dejaBadge, true);
  assert.equal(calculerGain(3, 4, null, "moi").rangApres, null);
  assert.equal(calculerGain(0, 0, [{ id: "x", nb_missions: 1 }], "moi").rangApres, 1);
});

test("calculerGain : déjà n°1, on le reste ; sans mission, pas de place avant", () => {
  const top = [{ id: "moi", nb_missions: 5 }, { id: "b", nb_missions: 4 }];
  assert.equal(calculerGain(0, 5, top, "moi").rangAvant, 1);
  assert.equal(calculerGain(0, 5, top, "moi").rangApres, 1);
  assert.equal(calculerGain(0, 0, top, "moi").rangAvant, null);
});
