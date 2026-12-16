import assert from "node:assert/strict";
import { test } from "node:test";
import { consigneLangue } from "./prompts.ts";

test("en français, les consignes de l'IA ne changent pas", () => {
  assert.equal(consigneLangue("fr"), "");
  assert.equal(consigneLangue("de"), "");
  assert.equal(consigneLangue(""), "");
});

test("en anglais ou en espagnol, l'IA reçoit la langue à utiliser sans changer le JSON", () => {
  assert.match(consigneLangue("en"), /en anglais/);
  assert.match(consigneLangue("es"), /en espagnol/);
  for (const l of ["en", "es"]) assert.match(consigneLangue(l), /noms de champs JSON/);
});
