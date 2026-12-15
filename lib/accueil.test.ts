import { test } from "node:test";
import assert from "node:assert/strict";
import { compteursMessagerie, etapesProfil, pourcentageProfil, salutation } from "./accueil.ts";

const vide = { photo: null, personnage: null, campus: null, formation: null, a_propos: null, competences: 0, experiences: 0 };

test("un profil vide est à 0 % et propose les 6 étapes", () => {
  const etapes = etapesProfil(vide);
  assert.equal(etapes.length, 6);
  assert.equal(pourcentageProfil(etapes), 0);
  assert.ok(etapes.every((e) => e.lien.startsWith("/profil/modifier#")));
});

test("un profil complet est à 100 %", () => {
  const etapes = etapesProfil({ photo: "a/b.jpg", personnage: null, campus: "lyon", formation: "M2 Data", a_propos: "Bonjour à tous", competences: 3, experiences: 1 });
  assert.equal(pourcentageProfil(etapes), 100);
});

test("des espaces seuls ne comptent pas comme une formation ou un « à propos »", () => {
  const etapes = etapesProfil({ ...vide, personnage: "violet", formation: "   ", a_propos: "\n" });
  assert.equal(pourcentageProfil(etapes), 17);
});

test("compte les non lus, les demandes reçues et envoyées en attente", () => {
  const c = compteursMessagerie([
    { statut: "en_attente", je_demande: false, non_lus: 0 },
    { statut: "en_attente", je_demande: true, non_lus: 0 },
    { statut: "en_attente", je_demande: false, non_lus: 0 },
    { statut: "acceptee", je_demande: true, non_lus: 3 },
    { statut: "refusee", je_demande: false, non_lus: 0 },
  ]);
  assert.deepEqual(c, { nonLus: 3, recues: 2, envoyees: 1 });
});

test("bonjour le jour, bonsoir le soir (heure de Paris)", () => {
  assert.equal(salutation(new Date("2026-12-15T09:00:00Z")), "Bonjour");
  assert.equal(salutation(new Date("2026-12-15T18:30:00Z")), "Bonsoir");
});
