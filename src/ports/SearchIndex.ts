// PORT : rendre un document trouvable par la recherche.
export interface SearchIndex {
  index(documentId: string, text: string): Promise<void>;
  search(query: string): Promise<string[]>; // ids des documents trouvés
}
