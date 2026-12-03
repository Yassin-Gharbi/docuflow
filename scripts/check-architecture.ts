// CONTRÔLE D'ARCHITECTURE : vérifie que les dépendances pointent vers le centre de l'hexagone.
// Lancez : npm run lint:architecture
//
// Le principe : on lit chaque fichier d'un dossier protégé, on liste ses « import »,
// et on échoue si l'un d'eux vise quelque chose d'interdit.
// Le schéma devient une RÈGLE vérifiée à chaque push, plus seulement un dessin.

import fs from "node:fs";
import path from "node:path";

interface Rule {
  folder: string; // dossier protégé
  forbidden: RegExp[]; // ce qu'il n'a pas le droit d'importer
  why: string; // la raison, affichée quand la règle est violée
}

const RULES: Rule[] = [
  {
    folder: "src/domain",
    forbidden: [/^express$/, /^(node:)?fs$/, /\/adapters\//, /\/application\//],
    why: "le domaine est le centre : il ne dépend ni d'un framework, ni du disque, ni des couches extérieures",
  },
  {
    folder: "src/application",
    forbidden: [/^express$/, /^(node:)?fs$/, /\/adapters\//],
    why: "un cas d'usage parle aux ports, jamais directement aux adaptateurs ni à Express",
  },
];

function filesIn(folder: string): string[] {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    return entry.isDirectory() ? filesIn(full) : full.endsWith(".ts") ? [full] : [];
  });
}

function importsOf(file: string): string[] {
  const source = fs.readFileSync(file, "utf8");
  return [...source.matchAll(/(?:import|export)[^'"]*from\s+["']([^"']+)["']/g)].map((m) => m[1]);
}

let violations = 0;
for (const rule of RULES) {
  for (const file of filesIn(rule.folder)) {
    for (const target of importsOf(file)) {
      if (rule.forbidden.some((pattern) => pattern.test(target))) {
        violations++;
        console.error(`✗ ${file} importe "${target}"\n  → ${rule.why}`);
      }
    }
  }
}

if (violations > 0) {
  console.error(`\n${violations} violation(s) de l'architecture hexagonale.`);
  process.exit(1);
}
console.log(`✓ Architecture respectée (${RULES.length} règle(s) vérifiée(s)).`);