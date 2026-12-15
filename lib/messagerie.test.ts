import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ajouterMessage, dateCourte, etiquetteStatut, explicationStatut, jourMessage, TEXTE_MAX, totalNonLus, validerTexte, type Message } from "./messagerie.ts";

test("accepte un message normal, même très court", () => {
  assert.equal(validerTexte("ok"), null);
  assert.equal(validerTexte("Jeudi 18 h devant la bibliothèque ?"), null);
});

test("refuse un message vide ou fait d'espaces", () => {
  assert.match(validerTexte("") ?? "", /Écris/);
  assert.match(validerTexte("   \n ") ?? "", /Écris/);
});

test("refuse un message trop long", () => {
  assert.equal(validerTexte("a".repeat(TEXTE_MAX)), null);
  assert.match(validerTexte("a".repeat(TEXTE_MAX + 1)) ?? "", /au plus/);
});

test("la limite du site est la même que celle de la base", () => {
  const sql = readFileSync(new URL("../supabase/migrations/012_messagerie.sql", import.meta.url), "utf8");
  assert.match(sql, new RegExp(`between 1 and ${TEXTE_MAX}\\)`));
});

const message = (id: string, cree_le: string): Message => ({ id, demande: "d", auteur: "a", texte: id, cree_le, lu_le: null });

test("un message reçu deux fois (envoi + temps réel) n'apparaît qu'une fois, dans l'ordre", () => {
  const liste = [message("1", "2026-12-15T10:00:00Z"), message("3", "2026-12-15T10:02:00Z")];
  const apres = ajouterMessage(liste, message("2", "2026-12-15T10:01:00Z"));
  assert.deepEqual(apres.map((m) => m.id), ["1", "2", "3"]);
  assert.equal(ajouterMessage(apres, message("2", "2026-12-15T10:01:00Z")), apres);
});

test("compte les messages non lus de toutes les conversations", () => {
  assert.equal(totalNonLus([]), 0);
  assert.equal(totalNonLus([{ non_lus: 2 }, { non_lus: 0 }, { non_lus: 3 }]), 5);
});

test("dates courtes à l'heure de Paris", () => {
  const maintenant = new Date("2026-12-15T15:00:00Z"); // mardi 16 h à Paris
  assert.equal(dateCourte("2026-12-15T09:05:00Z", maintenant), "10:05");
  assert.equal(dateCourte("2026-12-14T20:00:00Z", maintenant), "hier");
  assert.equal(dateCourte("2026-12-12T10:00:00Z", maintenant), "sam");
  assert.equal(dateCourte("2026-11-03T10:00:00Z", maintenant), "3 nov.");
  assert.equal(jourMessage("2026-12-15T09:05:00Z", maintenant), "Aujourd'hui");
  assert.equal(jourMessage("2026-12-14T09:05:00Z", maintenant), "Hier");
  assert.equal(jourMessage("2026-12-10T09:05:00Z", maintenant), "jeudi 10 décembre");
});

test("une demande non acceptée est marquée « En attente » et on explique pourquoi on ne peut pas écrire", () => {
  assert.equal(etiquetteStatut({ statut: "en_attente", je_demande: true })?.texte, "En attente");
  assert.equal(etiquetteStatut({ statut: "en_attente", je_demande: false })?.texte, "Demande reçue");
  assert.notEqual(
    etiquetteStatut({ statut: "en_attente", je_demande: true })?.couleur,
    etiquetteStatut({ statut: "en_attente", je_demande: false })?.couleur,
  );
  assert.equal(etiquetteStatut({ statut: "refusee", je_demande: false })?.texte, "Refusée");
  assert.equal(etiquetteStatut({ statut: "acceptee", je_demande: true }), null);
  assert.equal(explicationStatut({ statut: "acceptee", je_demande: true, prenom: "Mat" }), null);
  assert.match(explicationStatut({ statut: "en_attente", je_demande: true, prenom: "Mat" }) ?? "", /En attente de la réponse de Mat/);
  assert.match(explicationStatut({ statut: "en_attente", je_demande: false, prenom: "lola" }) ?? "", /lola attend ta réponse/);
  assert.match(explicationStatut({ statut: "refusee", je_demande: false, prenom: "lola" }) ?? "", /refusé/);
});
