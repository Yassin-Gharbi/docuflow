import { DomainError } from "../domain/errors";
import { canRead } from "../domain/rules";
import type { Document, User } from "../types";
import type { DocumentRepository } from "../ports/DocumentRepository";
import type { FileStorage } from "../ports/FileStorage";
import type { AuditLog } from "../ports/AuditLog";

interface Dependencies {
  repository: DocumentRepository;
  storage: FileStorage;
  auditLog: AuditLog;
}

// CAS D'USAGE : il orchestre le métier et les ports.
// Il ne sait pas s'il est appelé par HTTP, par un script ou par un test.
export class ReadDocument {
  constructor(private readonly deps: Dependencies) {}

  async execute(user: User, id: string): Promise<{ document: Document; content: string }> {
    const document = await this.deps.repository.findById(id);
    if (!document) throw new DomainError("NOT_FOUND", "Document introuvable");
    if (!canRead(user, document)) throw new DomainError("FORBIDDEN", "Vous n'avez pas le droit de lire ce document");

    const content = await this.deps.storage.read(document.fileKey);
    if (document.confidential) {
      await this.deps.auditLog.record({ at: new Date().toISOString(), who: user.id, action: "READ", documentId: id });
    }
    return { document, content };
  }
}
