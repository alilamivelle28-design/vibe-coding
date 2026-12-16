import { test } from "node:test";
import assert from "node:assert/strict";
import { cheminAvecLangue, cheminSansLangue, estLangue, langueDuCookie } from "./langues.ts";

test("le français par défaut si le cookie est absent ou inconnu", () => {
  assert.equal(langueDuCookie(undefined), "fr");
  assert.equal(langueDuCookie(""), "fr");
  assert.equal(langueDuCookie("de"), "fr");
  assert.equal(langueDuCookie("en"), "en");
  assert.equal(langueDuCookie("es"), "es");
});

test("seules fr, en et es sont des langues", () => {
  assert.ok(estLangue("fr"));
  assert.ok(!estLangue("FR"));
  assert.ok(!estLangue(null));
});

test("le proxy ne touche ni l'API, ni la connexion, ni un chemin qui a déjà une langue", () => {
  assert.ok(cheminSansLangue("/"));
  assert.ok(cheminSansLangue("/annonces"));
  assert.ok(cheminSansLangue("/apiculture"));
  assert.ok(!cheminSansLangue("/api/cv"));
  assert.ok(!cheminSansLangue("/auth/confirm"));
  assert.ok(!cheminSansLangue("/en/annonces"));
  assert.ok(!cheminSansLangue("/fr"));
});

test("ajoute la langue devant le chemin", () => {
  assert.equal(cheminAvecLangue("/", "fr"), "/fr");
  assert.equal(cheminAvecLangue("/annonces", "en"), "/en/annonces");
  assert.equal(cheminAvecLangue("/profil/modifier", "es"), "/es/profil/modifier");
});
