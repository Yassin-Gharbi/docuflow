import { INDEXING_DELAY_MS } from "../../config";
import type { SearchIndex } from "../../ports/SearchIndex";
import { readJson, writeJson } from "./jsonFile";

type Index = Record<string, string[]>;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function words(text: string): string[] {
  return [...new Set(text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2))];
}

export class JsonSearchIndex implements SearchIndex {
  async index(documentId: string, text: string) {
    await sleep(INDEXING_DELAY_MS); // simule l'extraction du texte (OCR)
    const index = readJson<Index>("index.json", {});
    for (const word of words(text)) {
      index[word] = index[word] ?? [];
      if (!index[word].includes(documentId)) index[word].push(documentId); // indexer deux fois ne crée pas de doublon
    }
    writeJson("index.json", index);
  }
  async search(query: string) {
    const index = readJson<Index>("index.json", {});
    const lists = words(query).map((w) => index[w] ?? []);
    if (lists.length === 0) return [];
    return lists.reduce((acc, l) => acc.filter((id) => l.includes(id)));
  }
}
