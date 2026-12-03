import fs from "node:fs";
import path from "node:path";
import { dataDir } from "../../config";

// Petit utilitaire partagé par les adaptateurs « fichier JSON ».
export function readJson<T>(name: string, fallback: T): T {
  const file = path.join(dataDir(), name);
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function writeJson(name: string, value: unknown): void {
  fs.mkdirSync(dataDir(), { recursive: true });
  fs.writeFileSync(path.join(dataDir(), name), JSON.stringify(value, null, 2));
}
