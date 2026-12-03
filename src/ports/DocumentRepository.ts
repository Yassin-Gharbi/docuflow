import type { Document } from "../types";

// PORT : ce dont le métier a besoin pour ranger les fiches des documents.
// Il dit QUOI, jamais COMMENT (fichier JSON, PostgreSQL…).
export interface DocumentRepository {
  save(doc: Document): Promise<void>;
  findById(id: string): Promise<Document | undefined>;
  findAll(): Promise<Document[]>;
}
