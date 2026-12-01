"use strict";

// Garantit que index.html fonctionne depuis un clone neuf (ou un ZIP GitHub) :
// chaque fichier local référencé par <script src> / <link href> doit exister
// ET être versionné — un fichier présent seulement en local (ignoré par
// .gitignore) passerait sur la machine du dev mais casserait ailleurs.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const refs = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((u) => !/^(?:[a-z]+:|\/\/|#)/i.test(u));

function gitTracked() {
  try {
    const out = execFileSync("git", ["ls-files", "-z"], { cwd: root, stdio: ["ignore", "pipe", "ignore"] });
    return new Set(out.toString().split("\0").filter(Boolean));
  } catch {
    return null; // pas un dépôt git (ex. ZIP extrait) : on ne vérifie que l'existence
  }
}

test("index.html ne référence aucune ressource externe (build autonome)", () => {
  const external = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="((?:https?:)?\/\/[^"]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(external, []);
});

test("toutes les ressources locales de index.html existent et sont versionnées", () => {
  assert.ok(refs.length > 0);
  const tracked = gitTracked();
  const missing = refs.filter((r) => !fs.existsSync(path.join(root, r)));
  assert.deepStrictEqual(missing, [], "fichiers absents");
  if (tracked) {
    const untracked = refs.filter((r) => !tracked.has(r));
    assert.deepStrictEqual(untracked, [], "fichiers non versionnés (vérifier .gitignore)");
  }
});
