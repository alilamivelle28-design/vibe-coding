import { test } from "node:test";
import assert from "node:assert/strict";
import { cleExperience, lireExperiencesIA, validerExperiencesCochees } from "./experiences-cv.ts";
import { EXPERIENCES_MAX } from "./profil.ts";
import { PROMPT_CV } from "./ia/prompts.ts";

const exp = (intitule: string, structure = "", periode = "", description = "") => ({
  intitule,
  structure,
  periode,
  description,
});
const reponse = (experiences: unknown) => JSON.stringify({ competences: [], experiences });

test("lit les expériences d'une réponse correcte", () => {
  assert.deepEqual(
    lireExperiencesIA(
      reponse([
        {
          intitule: "Stage photo",
          structure: "Studio Lumière",
          periode: "2024 – 2025",
          description: "Shootings produits.",
        },
      ]),
    ),
    [exp("Stage photo", "Studio Lumière", "2024 – 2025", "Shootings produits.")],
  );
});

test("une réponse sans expériences donne une liste vide, une réponse illisible donne null", () => {
  assert.deepEqual(lireExperiencesIA('{"competences": ["SQL"]}'), []);
  assert.deepEqual(lireExperiencesIA(reponse([])), []);
  assert.equal(lireExperiencesIA("pas du json"), null);
  assert.equal(lireExperiencesIA("[1, 2]"), null);
});

test("accepte la réponse entourée de ```json", () => {
  assert.equal(lireExperiencesIA("```json\n" + reponse([{ intitule: "Babysitting" }]) + "\n```")?.length, 1);
});

test("écarte une expérience sans intitulé correct", () => {
  assert.deepEqual(
    lireExperiencesIA(reponse([{ structure: "Fnac" }, { intitule: "" }, { intitule: "x" }, "texte", 3, null])),
    [],
  );
  assert.deepEqual(lireExperiencesIA(reponse([{ intitule: "Contact : jean@mail.fr" }])), []);
});

test("vide un champ facultatif qui contient des coordonnées au lieu de perdre l'expérience", () => {
  const [e] = lireExperiencesIA(
    reponse([
      {
        intitule: "Vendeur",
        structure: "www.boutique.fr",
        periode: "2023",
        description: "Appelez-moi au 06 12 34 56 78",
      },
    ]),
  )!;
  assert.deepEqual(e, exp("Vendeur", "", "2023", ""));
});

test("une période avec des années reste acceptée", () => {
  assert.equal(
    lireExperiencesIA(reponse([{ intitule: "Stage", periode: "09/2023 - 06/2024" }]))?.[0].periode,
    "09/2023 - 06/2024",
  );
});

test("un champ trop long est vidé", () => {
  const [e] = lireExperiencesIA(reponse([{ intitule: "Stage", description: "a".repeat(2000) }]))!;
  assert.equal(e.description, "");
});

test("enlève les doublons, y compris avec les expériences déjà sur le profil", () => {
  const liste = lireExperiencesIA(
    reponse([
      { intitule: "Stage photo", structure: "Studio" },
      { intitule: "stage  PHOTO", structure: "studio" },
      { intitule: "Serveur", structure: "Café" },
      { intitule: "Babysitting" },
    ]),
    [{ intitule: "Serveur", structure: "Café" }],
  );
  assert.deepEqual(
    liste?.map((e) => e.intitule),
    ["Stage photo", "Babysitting"],
  );
});

test("garde au plus le maximum d'expériences", () => {
  const beaucoup = Array.from({ length: 25 }, (_, i) => ({ intitule: `Expérience ${i + 1}` }));
  assert.equal(lireExperiencesIA(reponse(beaucoup))?.length, EXPERIENCES_MAX);
});

test("la clé ignore majuscules, accents et espaces", () => {
  assert.equal(
    cleExperience({ intitule: " Équipier ", structure: null }),
    cleExperience({ intitule: "equipier", structure: "" }),
  );
});

test("vérifie les expériences cochées avant l'enregistrement", () => {
  assert.equal(validerExperiencesCochees([exp("Stage photo")], 0), null);
  assert.match(validerExperiencesCochees([exp("Stage photo")], EXPERIENCES_MAX) ?? "", /au plus/);
  assert.match(validerExperiencesCochees([exp("")], 0) ?? "", /intitulé/);
  assert.match(validerExperiencesCochees([exp("Stage", "moi@mail.fr")], 0) ?? "", /coordonnées/);
  assert.match(validerExperiencesCochees([exp("Stage", "Fnac"), exp("stage", "FNAC")], 0) ?? "", /deux fois/);
});

test("la consigne du CV demande aussi les expériences, sans coordonnées", () => {
  assert.match(PROMPT_CV, /"experiences"/);
  assert.match(PROMPT_CV, /intitule/);
});
