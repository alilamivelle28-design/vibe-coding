import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAMPUS, CATEGORIES, FAMILLES_CATEGORIES, TITRE_MAX, validateAnnonce } from "./annonces.ts";

const valide = {
  type: "propose",
  categorie: "photo",
  titre: "Shooting portrait",
  description: "Je fais des photos pour vos CV et vos books.",
  remunere: true,
};

test("accepte une annonce complète", () => {
  assert.equal(validateAnnonce(valide), null);
});

test("refuse un type ou une catégorie inconnus", () => {
  assert.match(validateAnnonce({ ...valide, type: "vend" }) ?? "", /proposes ou si tu cherches/);
  assert.match(validateAnnonce({ ...valide, categorie: "cuisine" }) ?? "", /catégorie/);
  assert.match(validateAnnonce({ ...valide, categorie: "toString" }) ?? "", /catégorie/);
});

test("refuse un titre vide, fait d'espaces ou trop long", () => {
  assert.match(validateAnnonce({ ...valide, titre: "" }) ?? "", /titre/);
  assert.match(validateAnnonce({ ...valide, titre: "    " }) ?? "", /titre/);
  assert.match(validateAnnonce({ ...valide, titre: "a".repeat(TITRE_MAX + 1) }) ?? "", /au plus/);
});

test("refuse une description trop courte", () => {
  assert.match(validateAnnonce({ ...valide, description: "court" }) ?? "", /description/);
});

test("compte 15 catégories réparties en 2 familles", () => {
  assert.equal(FAMILLES_CATEGORIES.length, 2);
  assert.equal(Object.keys(CATEGORIES).length, 15);
});

test("les catégories du site sont les mêmes que celles de la base", () => {
  const sql = readFileSync(new URL("../supabase/migrations/002_annonces.sql", import.meta.url), "utf8");
  const bloc = sql.match(/categorie in \(([^)]*)\)/)?.[1] ?? "";
  const dansLaBase = [...bloc.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(dansLaBase, Object.keys(CATEGORIES).sort());
});

test("demande un campus de la liste quand le formulaire en envoie un", () => {
  assert.equal(validateAnnonce({ ...valide, campus: "lyon" }), null);
  assert.match(validateAnnonce({ ...valide, campus: "" }) ?? "", /campus/);
  assert.match(validateAnnonce({ ...valide, campus: "marseille" }) ?? "", /campus/);
  assert.match(validateAnnonce({ ...valide, campus: "toString" }) ?? "", /campus/);
});

test("compte les 7 campus de l'ESP", () => {
  assert.deepEqual(Object.values(CAMPUS), ["Paris", "Lyon", "Bordeaux", "Toulouse", "Nantes", "Lille", "Strasbourg"]);
});

test("les campus du site sont les mêmes que ceux de la base", () => {
  const sql = readFileSync(new URL("../supabase/migrations/006_campus.sql", import.meta.url), "utf8");
  const bloc = sql.match(/campus in \(([^)]*)\)/)?.[1] ?? "";
  const dansLaBase = [...bloc.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(dansLaBase, Object.keys(CAMPUS).sort());
});

test("choixStable : même id, même choix ; reste dans la liste ; ids différents répartis", async () => {
  const { choixStable } = await import("./annonces.ts");
  const id = "f0000000-0000-4000-8000-000000000001";
  assert.equal(choixStable(id, 15), choixStable(id, 15));
  const vus = new Set<number>();
  for (let i = 0; i < 200; i++) {
    const n = choixStable(`a${i}-${i * 7}`, 15);
    assert.ok(n >= 0 && n < 15);
    vus.add(n);
  }
  assert.ok(vus.size > 10, "les étiquettes doivent varier d'une annonce à l'autre");
  assert.equal(choixStable(id, 0), 0);
});

test("une annonce expire 30 jours après sa dernière modification, sauf les tâches d'événements", async () => {
  const { estEnLigne, joursAvantExpiration, dateLimiteEnLigne } = await import("./annonces.ts");
  const maintenant = Date.parse("2026-12-31T12:00:00Z");
  assert.equal(joursAvantExpiration("2026-12-31T12:00:00Z", maintenant), 30);
  assert.equal(joursAvantExpiration("2026-12-25T12:00:00Z", maintenant), 24);
  assert.equal(joursAvantExpiration("2026-12-01T12:00:00Z", maintenant), 0);
  assert.ok(estEnLigne({ modifie_le: "2026-12-02T12:00:00Z" }, maintenant));
  assert.ok(!estEnLigne({ modifie_le: "2026-12-01T12:00:00Z" }, maintenant));
  assert.ok(!estEnLigne({ modifie_le: "2026-10-01T12:00:00Z" }, maintenant));
  assert.ok(estEnLigne({ modifie_le: "2026-10-01T12:00:00Z", evenement: "e1" }, maintenant));
  assert.ok(estEnLigne({}, maintenant));
  assert.equal(dateLimiteEnLigne(maintenant), "2026-12-01T12:00:00.000Z");
});

test("la recherche garde les mots et retire ce qui changerait le filtre de la base", async () => {
  const { nettoyerRecherche, RECHERCHE_MAX } = await import("./annonces.ts");
  assert.equal(nettoyerRecherche("  montage   vidéo "), "montage vidéo");
  assert.equal(nettoyerRecherche("photo,titre.eq.x"), "photo titre.eq.x");
  assert.equal(nettoyerRecherche("a%b*c(d)\"e\\f"), "a b c d e f");
  assert.equal(nettoyerRecherche("l'appart"), "l'appart");
  assert.equal(nettoyerRecherche(["photo"]), "");
  assert.equal(nettoyerRecherche(undefined), "");
  assert.equal(nettoyerRecherche("x".repeat(200)).length, RECHERCHE_MAX);
});
