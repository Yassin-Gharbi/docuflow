import { canRead } from "../domain/rules";
import type { Document, User } from "../types";
import type { DocumentRepository } from "../ports/DocumentRepository";
import type { SearchIndex } from "../ports/SearchIndex";

export class SearchDocuments {
  constructor(private readonly deps: { repository: DocumentRepository; searchIndex: SearchIndex }) {}

  async execute(user: User, query: string): Promise<Document[]> {
    const all = await this.deps.repository.findAll();
    const ids = query ? new Set(await this.deps.searchIndex.search(query)) : null;
    return all.filter((d) => (ids ? ids.has(d.id) : true)).filter((d) => canRead(user, d));
  }
}
