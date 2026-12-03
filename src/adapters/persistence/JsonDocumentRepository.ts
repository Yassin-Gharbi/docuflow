import type { Document } from "../../types";
import type { DocumentRepository } from "../../ports/DocumentRepository";
import { readJson, writeJson } from "./jsonFile";

// ADAPTATEUR : le port DocumentRepository, branché sur un fichier JSON.
// Demain, un PostgresDocumentRepository implémentera le même port.
export class JsonDocumentRepository implements DocumentRepository {
  async save(doc: Document) {
    const docs = readJson<Document[]>("documents.json", []);
    docs.push(doc);
    writeJson("documents.json", docs);
  }
  async findById(id: string) {
    return readJson<Document[]>("documents.json", []).find((d) => d.id === id);
  }
  async findAll() {
    return readJson<Document[]>("documents.json", []);
  }
}
