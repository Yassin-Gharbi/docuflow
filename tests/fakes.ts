// Faux adaptateurs EN MÉMOIRE, utilisés par les tests des étapes 2 et 6.
// Ils implémentent les ports que vous allez écrire dans src/ports/.
// Lisez-les : ils vous montrent exactement les méthodes attendues pour chaque port.

import type { AuditEntry, Document } from "../src/types";
import type { DocumentRepository } from "../src/ports/DocumentRepository";
import type { FileStorage } from "../src/ports/FileStorage";
import type { AuditLog } from "../src/ports/AuditLog";
import type { SearchIndex } from "../src/ports/SearchIndex";
import type { DomainEvent, EventBus } from "../src/ports/EventBus";
import type { Notifier } from "../src/ports/Notifier";

export class FakeRepository implements DocumentRepository {
  documents: Document[] = [];
  async save(doc: Document) { this.documents.push(doc); }
  async findById(id: string) { return this.documents.find((d) => d.id === id); }
  async findAll() { return [...this.documents]; }
}

export class FakeStorage implements FileStorage {
  files = new Map<string, string>();
  async store(content: string) {
    const key = "file-" + (this.files.size + 1);
    this.files.set(key, content);
    return key;
  }
  async read(key: string) {
    const content = this.files.get(key);
    if (content === undefined) throw new Error("Fichier introuvable : " + key);
    return content;
  }
}

export class FakeAuditLog implements AuditLog {
  entries: AuditEntry[] = [];
  async record(entry: AuditEntry) { this.entries.push(entry); }
  async findAll() { return [...this.entries]; }
}

export class FakeSearchIndex implements SearchIndex {
  indexed: { documentId: string; text: string }[] = [];
  async index(documentId: string, text: string) { this.indexed.push({ documentId, text }); }
  async search(_query: string) { return this.indexed.map((i) => i.documentId); }
}

export class FakeEventBus implements EventBus {
  published: DomainEvent[] = [];
  publish(event: DomainEvent) { this.published.push(event); }
  subscribe(_type: DomainEvent["type"], _handler: (e: DomainEvent) => Promise<void>) {}
}

export class FakeNotifier implements Notifier {
  sent: { userId: string; message: string }[] = [];
  async notify(userId: string, message: string) { this.sent.push({ userId, message }); }
}
