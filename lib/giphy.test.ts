import { test } from "node:test";
import assert from "node:assert/strict";
import { cheminPdpGif, estIdGif, gifDuChemin, gifDuMessage, lienGif, lienGifFixe, lireGifs, MEMES_GIF, texteGif } from "./giphy.ts";

const moi = "0b6c3e5a-1f2d-4c3b-9a8e-7d6c5b4a3f21";

test("10 mèmes GIF, chacun avec une clé différente", () => {
  assert.equal(MEMES_GIF.length, 10);
  assert.equal(new Set(MEMES_GIF.map((m) => m.cle)).size, 10);
});

test("le chemin d'une pdp GIF respecte la règle de la base sur les photos, et on retrouve le GIF", () => {
  // Même expression que profils_publics_photo_ok (supabase/migrations/008_photo_profil.sql).
  const regle = new RegExp("^" + moi + "/[0-9A-Za-z_-]{1,60}\\.(jpg|png|webp)$");
  const chemin = cheminPdpGif(moi, "NTur7XlVDUdqM");
  assert.match(chemin, regle);
  assert.equal(gifDuChemin(chemin), "NTur7XlVDUdqM");
  assert.equal(gifDuChemin(`${moi}/1765900000000.jpg`), null);
  assert.equal(gifDuChemin(null), null);
});

test("un message GIF n'est reconnu que s'il ne contient que le GIF", () => {
  assert.equal(gifDuMessage(texteGif("abc123")), "abc123");
  assert.equal(gifDuMessage("  [gif:abc123] "), "abc123");
  assert.equal(gifDuMessage("regarde [gif:abc123]"), null);
  assert.equal(gifDuMessage("[gif:../../x]"), null);
  assert.equal(gifDuMessage("salut"), null);
});

test("lireGifs garde les identifiants propres et des liens GIPHY seulement", () => {
  const gifs = lireGifs({
    data: [
      { id: "abc123", title: "This is fine", images: { fixed_width: { webp: "https://media2.giphy.com/media/abc123/200w.webp" } } },
      { id: "def456", title: "x", images: { fixed_width: { url: "https://pirate.example/x.gif" } } },
      { id: "<script>", title: "mauvais" },
      "n'importe quoi",
    ],
  });
  assert.deepEqual(gifs, [
    { id: "abc123", titre: "This is fine", apercu: "https://media2.giphy.com/media/abc123/200w.webp" },
    { id: "def456", titre: "x", apercu: lienGif("def456") },
  ]);
  assert.deepEqual(lireGifs(null), []);
  assert.equal(estIdGif("a/b"), false);
});

test("la pdp utilise l'image fixe du GIF (elle ne bouge pas)", () => {
  assert.equal(lienGifFixe("abc123"), "https://media.giphy.com/media/abc123/200w_s.gif");
});
