import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAMPUS } from "./annonces.ts";
import { ligneAlternance, ACCESSOIRES, PERSONNAGES, estAccessoire, estPersonnage, A_PROPOS_MAX, contientCoordonnees, initiales, nettoyer, ouNull, validerExperience, validerProfil } from "./profil.ts";

const vide = { alternance: false, entreprise: "", poste: "", formation: "", campus: "", a_propos: "" };

test("un profil vide peut être enregistré (tout est facultatif)", () => {
  assert.equal(validerProfil(vide), null);
});

test("accepte un profil normal, avec des années dans « à propos »", () => {
  assert.equal(
    validerProfil({
      alternance: true,
      entreprise: "Agence Lumière",
      poste: "Assistante vidéo",
      formation: "M2 Data",
      campus: "lyon",
      a_propos: "Je fais des photos de soirées.\n\nPromo 2023 - 2025, alternance 2024-2025.",
    }),
    null,
  );
});

test("refuse les coordonnées dans les champs publics", () => {
  assert.match(validerProfil({ ...vide, alternance: true, entreprise: "rh@lumiere.fr" }) ?? "", /coordonnées/);
  assert.match(validerProfil({ ...vide, alternance: true, poste: "Tél 06 12 34 56 78" }) ?? "", /coordonnées/);
  assert.match(validerProfil({ ...vide, a_propos: "Mon site : www.alila.fr, viens voir" }) ?? "", /coordonnées/);
  assert.match(validerProfil({ ...vide, a_propos: "Appelle-moi au 06 12 34 56 78 !" }) ?? "", /coordonnées/);
  assert.match(validerProfil({ ...vide, a_propos: "Écris au +33 6 12 34 56 78 !" }) ?? "", /coordonnées/);
  assert.match(validerProfil({ ...vide, formation: "https://esd.fr" }) ?? "", /coordonnées/);
});

test("refuse un campus inconnu et les champs trop longs ou trop courts", () => {
  assert.match(validerProfil({ ...vide, campus: "marseille" }) ?? "", /campus/);
  assert.match(validerProfil({ ...vide, alternance: true, entreprise: "a".repeat(81) }) ?? "", /au plus/);
  assert.match(validerProfil({ ...vide, a_propos: "a".repeat(A_PROPOS_MAX + 1) }) ?? "", /au plus/);
  assert.match(validerProfil({ ...vide, a_propos: "Salut" }) ?? "", /au moins/);
});

test("une expérience demande un intitulé, et la période peut contenir des années", () => {
  const exp = { intitule: "", structure: "", periode: "", description: "" };
  assert.match(validerExperience(exp) ?? "", /intitulé/);
  assert.equal(validerExperience({ ...exp, intitule: "Stage photo", periode: "sept. 2024 – févr. 2025" }), null);
  assert.equal(validerExperience({ ...exp, intitule: "Stage", periode: "2023 2024 2025" }), null);
  assert.match(validerExperience({ ...exp, intitule: "Stage", description: "Tél 0612345678" }) ?? "", /coordonnées/);
  assert.match(validerExperience({ ...exp, intitule: "Stage", structure: "contact@agence.fr" }) ?? "", /coordonnées/);
});

test("contientCoordonnees garde les années, refuse les numéros", () => {
  assert.equal(contientCoordonnees("Promo 2023 - 2025"), false);
  assert.equal(contientCoordonnees("0612345678"), true);
  assert.equal(contientCoordonnees("06.12.34.56.78"), true);
});

test("nettoie les espaces et met null pour un champ vide", () => {
  assert.equal(nettoyer("  M2   Data  "), "M2 Data");
  assert.equal(nettoyer("Ligne 1  \n\n\n\n  Ligne   2", true), "Ligne 1\n\nLigne 2");
  assert.equal(ouNull("   "), null);
});

test("initiales du prénom", () => {
  assert.equal(initiales("alila"), "A");
  assert.equal(initiales("Jean-Marc"), "JM");
});

test("les campus du profil sont les mêmes que ceux de la base", () => {
  const sql = readFileSync(new URL("../supabase/migrations/007_profil_public.sql", import.meta.url), "utf8");
  const liste = sql.match(/profils_publics_campus_ok check \(campus in \(([^)]*)\)/)?.[1] ?? "";
  const cles = [...liste.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual(cles.sort(), Object.keys(CAMPUS).sort());
});

test("les personnages du site sont les mêmes que ceux de la base", () => {
  const sql = readFileSync(new URL("../supabase/migrations/010_personnages_couleurs.sql", import.meta.url), "utf8");
  const liste = sql.match(/profils_publics_personnage_ok check \(personnage in \(([^)]*)\)/)?.[1] ?? "";
  const cles = [...liste.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual(cles.sort(), Object.keys(PERSONNAGES).sort());
  assert.equal(estPersonnage("ciel"), true);
  assert.equal(estPersonnage("toString"), false);
});

test("les accessoires du site sont les mêmes que ceux de la base", () => {
  const sql = readFileSync(new URL("../supabase/migrations/009_accessoire.sql", import.meta.url), "utf8");
  const liste = sql.match(/profils_publics_accessoire_ok check \(accessoire in \(([^)]*)\)/)?.[1] ?? "";
  const cles = [...liste.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual(cles.sort(), Object.keys(ACCESSOIRES).sort());
  assert.equal(estAccessoire("couronne"), true);
  assert.equal(estAccessoire("constructor"), false);
});

test("hors alternance, l'entreprise et le poste ne comptent pas ; la ligne du profil suit l'alternance", () => {
  assert.equal(validerProfil({ ...vide, alternance: false, entreprise: "rh@lumiere.fr" }), null);
  const base = { alternance: true, alternance_entreprise: "Agence Lumière", alternance_poste: "Assistante vidéo" };
  assert.equal(ligneAlternance(base), "En alternance chez Agence Lumière · Assistante vidéo");
  assert.equal(ligneAlternance({ ...base, alternance_poste: null }), "En alternance chez Agence Lumière");
  assert.equal(ligneAlternance({ ...base, alternance: false }), null);
});
