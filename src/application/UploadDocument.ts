import { randomUUID } from "node:crypto";
import { checkUploadPermission, validateUploadRequest } from "../domain/rules";
import type { Document, UploadRequest, User } from "../types";
import type { DocumentRepository } from "../ports/DocumentRepository";
import type { FileStorage } from "../ports/FileStorage";
import type { AuditLog } from "../ports/AuditLog";
import type { SearchIndex } from "../ports/SearchIndex";
import type { EventBus } from "../ports/EventBus";

// CAS D'USAGE : « déposer un document ». Il orchestre le métier et les ports,
// dans le bon ordre. Il ne sait pas s'il est appelé par HTTP, par un script ou par un test.

interface Dependencies {
  repository: DocumentRepository;
  storage: FileStorage;
  auditLog: AuditLog;
  searchIndex?: SearchIndex; // indexation pendant la requête (version actuelle)
  eventBus?: EventBus; // publication d'événements (version B)
}

export class UploadDocument {
  constructor(private readonly deps: Dependencies) {}

  async execute(user: User, request: UploadRequest): Promise<Document> {
    // 1. Les règles d'abord : rien n'est stocké si la demande est refusée
    validateUploadRequest(request);
    checkUploadPermission(user, request);

    // 2. Le fichier, puis la fiche qui pointe vers lui
    const fileKey = await this.deps.storage.store(request.content);
    const doc: Document = {
      id: randomUUID(),
      title: request.title.trim(),
      department: request.department,
      confidential: !!request.confidential,
      concernedEmployee: request.concernedEmployee,
      mimeType: request.mimeType,
      size: request.content.length,
      author: user.id,
      uploadedAt: new Date().toISOString(),
      fileKey,
    };
    await this.deps.repository.save(doc);

    // 3. L'audit reste synchrone : c'est une obligation, pas une option
    await this.deps.auditLog.record({ at: doc.uploadedAt, who: user.id, action: "UPLOAD", documentId: doc.id });

    // 4. Avec un bus : on annonce le fait et on répond tout de suite.
    //    Sans bus : on garde l'indexation actuelle (les anciens tests l'utilisent encore).
    if (this.deps.eventBus) {
      // Pas de `await` : on n'attend pas les abonnés
      this.deps.eventBus.publish({
        type: "DocumentUploaded",
        document: doc,
        content: request.content,
      });
    } else if (this.deps.searchIndex) {
      await this.deps.searchIndex.index(doc.id, doc.title + " " + request.content);
    }

    return doc;
  }
}