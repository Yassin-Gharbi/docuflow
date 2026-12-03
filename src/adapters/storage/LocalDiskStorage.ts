import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { dataDir } from "../../config";
import type { FileStorage } from "../../ports/FileStorage";

// ADAPTATEUR : fichiers rangés sur le disque local (développement, démo).
export class LocalDiskStorage implements FileStorage {
  private folder() {
    return path.join(dataDir(), "storage");
  }
  async store(content: string) {
    const key = randomUUID() + ".txt";
    fs.mkdirSync(this.folder(), { recursive: true });
    fs.writeFileSync(path.join(this.folder(), key), content);
    return key;
  }
  async read(key: string) {
    return fs.readFileSync(path.join(this.folder(), key), "utf8");
  }
}
