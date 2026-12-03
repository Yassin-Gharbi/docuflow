import { randomUUID } from "node:crypto";
import type { FileStorage } from "../../ports/FileStorage";

// ADAPTATEUR : fichiers gardés en mémoire. Lancez « DOCUFLOW_STORAGE=memory npm start » :
// l'application change d'outil de stockage sans qu'une seule règle métier ne bouge.
// En production, un S3ObjectStorage (stockage objet hébergé dans l'UE) implémenterait le même port.
export class InMemoryStorage implements FileStorage {
  private files = new Map<string, string>();
  async store(content: string) {
    const key = randomUUID();
    this.files.set(key, content);
    return key;
  }
  async read(key: string) {
    const content = this.files.get(key);
    if (content === undefined) throw new Error("Fichier introuvable");
    return content;
  }
}
