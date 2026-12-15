import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAMPUS, CATEGORIES, TITRE_MAX } from "./annonces.ts";
import {
  aujourdhuiParis,
  estAVenir,
  EVENEMENT_DESCRIPTION_MAX,
  EVENEMENT_TITRE_MAX,
  formatPeriode,
  pastilleDate,
  TACHE_DESCRIPTION_MAX,
  TACHE_TITRE_MAX,
  validateEvenement,
  validateTache,
  valeursEvenement,
} from "./evenements.ts";

const sql = readFileSync(new URL("../supabase/migrations/014_evenements.sql", import.meta.url), "utf8");

const evenement = {
  titre: "Portes ouvertes · Lyon",
  description: "Visite du campus et rencontre avec les étudiants.",
  debut: "2027-01-30",
  fin: "",
  horaires: "De 10h à 17h",
  lieu: "Campus ESP Lyon",
  campus: "lyon",
  lien: "https://espub.org/evenements/",
};

const tache = {
  titre: "Photographe",
  description: "Prendre des photos de la journée pour les réseaux.",
  categorie: "photo",
  remunere: false,
};

test("accepte un événement complet, et sans campus (tous les campus)", () => {
  assert.equal(validateEvenement(evenement), null);
  assert.equal(validateEvenement({ ...evenement, campus: "", lien: "", horaires: "", lieu: "" }), null);
});

test("refuse un titre ou une description hors limites", () => {
  assert.match(validateEvenement({ ...evenement, titre: "  " }) ?? "", /titre/);
  assert.match(validateEvenement({ ...evenement, titre: "a".repeat(EVENEMENT_TITRE_MAX + 1) }) ?? "", /au plus/);
  assert.match(validateEvenement({ ...evenement, description: "court" }) ?? "", /description/);
  assert.match(
    validateEvenement({ ...evenement, description: "a".repeat(EVENEMENT_DESCRIPTION_MAX + 1) }) ?? "",
    /au plus/,
  );
});

test("refuse des dates absentes, impossibles ou à l'envers", () => {
  assert.match(validateEvenement({ ...evenement, debut: "" }) ?? "", /date de début/);
  assert.match(validateEvenement({ ...evenement, debut: "2027-02-30" }) ?? "", /date de début/);
  assert.match(validateEvenement({ ...evenement, fin: "2027-01-29" }) ?? "", /après/);
  assert.equal(validateEvenement({ ...evenement, fin: "2027-02-01" }), null);
});

test("refuse un campus inconnu et un lien qui n'est pas https", () => {
  assert.match(validateEvenement({ ...evenement, campus: "marseille" }) ?? "", /campus/);
  assert.match(validateEvenement({ ...evenement, lien: "http://espub.org" }) ?? "", /https/);
  assert.match(validateEvenement({ ...evenement, lien: "javascript:alert(1)" }) ?? "", /https/);
});

test("nettoie les valeurs envoyées à la base", () => {
  assert.deepEqual(valeursEvenement({ ...evenement, titre: "  Fête  ", fin: "2027-01-30", lieu: " ", campus: "" }), {
    titre: "Fête",
    description: evenement.description,
    debut: "2027-01-30",
    fin: null,
    horaires: "De 10h à 17h",
    lieu: null,
    campus: null,
    lien: "https://espub.org/evenements/",
  });
});

test("valide une tâche : nom, description, catégorie", () => {
  assert.equal(validateTache(tache), null);
  assert.match(validateTache({ ...tache, titre: "a" }) ?? "", /nom/);
  assert.match(validateTache({ ...tache, titre: "a".repeat(TACHE_TITRE_MAX + 1) }) ?? "", /au plus/);
  assert.match(validateTache({ ...tache, description: "a".repeat(TACHE_DESCRIPTION_MAX + 1) }) ?? "", /au plus/);
  assert.match(validateTache({ ...tache, categorie: "cuisine" }) ?? "", /catégorie/);
});

test("le nom d'une tâche tient dans le titre d'une annonce", () => {
  assert.ok(TACHE_TITRE_MAX <= TITRE_MAX);
});

test("garde la tâche ouverte tant que l'événement n'est pas fini", () => {
  assert.equal(estAVenir({ debut: "2026-12-16", fin: null }, "2026-12-16"), true);
  assert.equal(estAVenir({ debut: "2026-12-16", fin: null }, "2026-12-17"), false);
  assert.equal(estAVenir({ debut: "2026-12-01", fin: "2026-12-31" }, "2026-12-17"), true);
});

test("la date du jour est celle de Paris", () => {
  // 23 h 30 à Londres le 31 décembre = déjà le 1er janvier à Paris.
  assert.equal(aujourdhuiParis(new Date("2026-12-31T23:30:00Z")), "2027-01-01");
});

test("écrit les dates en français", () => {
  assert.equal(formatPeriode("2026-12-16", null), "mer. 16 décembre");
  assert.equal(formatPeriode("2026-12-21", "2026-12-22"), "du lun. 21 au mar. 22 décembre");
  assert.equal(formatPeriode("2026-12-30", "2027-01-01"), "du mer. 30 décembre au ven. 1 janvier");
  assert.deepEqual(pastilleDate("2027-01-16"), { jour: "16", mois: "janv." });
});

test("les limites du site sont celles de la base", () => {
  assert.match(sql, new RegExp(`titre\\)\\) between 3 and ${EVENEMENT_TITRE_MAX}\\)`));
  assert.match(sql, new RegExp(`description\\)\\) between 10 and ${EVENEMENT_DESCRIPTION_MAX}\\)`));
  assert.match(sql, new RegExp(`titre\\)\\) between 3 and ${TACHE_TITRE_MAX}\\)`));
  assert.match(sql, new RegExp(`description\\)\\) between 10 and ${TACHE_DESCRIPTION_MAX}\\)`));
});

test("les catégories des tâches et les campus des événements sont ceux du site", () => {
  const categories = [...(sql.match(/categorie in \(([^)]*)\)/)?.[1] ?? "").matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual(categories.sort(), Object.keys(CATEGORIES).sort());
  const campus = [...(sql.match(/campus in \(([^)]*)\)/)?.[1] ?? "").matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
  assert.deepEqual(campus.sort(), Object.keys(CAMPUS).sort());
});

test("les événements relevés sur espub.org sont marqués pour pouvoir être retirés", () => {
  const seed = readFileSync(new URL("../supabase/seed/evenements_espub.sql", import.meta.url), "utf8");
  const retrait = readFileSync(new URL("../supabase/seed/retirer_evenements_espub.sql", import.meta.url), "utf8");
  assert.match(seed, /'espub'/);
  assert.match(retrait, /where source = 'espub'/);
  // Aucune adresse e-mail ni numéro de téléphone dans les données relevées.
  assert.doesNotMatch(seed, /@|\b0\d([ .]?\d{2}){4}\b/);
});
