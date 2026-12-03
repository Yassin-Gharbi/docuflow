// Reprise des anciens documents (les 200 000 fichiers des dossiers partagés).
// Lancez : npx tsx scripts/import-legacy.ts scripts/legacy-sample.json
//
// Ce script ne passe PAS par HTTP. Il réutilise le MÊME cas d'usage que l'API :
// deuxième « porte d'entrée », mêmes règles, zéro copier-coller.

import fs from "node:fs";
import type { UploadRequest } from "../src/types";
import { findUser } from "../src/users";
import { UploadDocument } from "../src/application/UploadDocument";
import { DomainError } from "../src/domain/errors";
import { JsonDocumentRepository } from "../src/adapters/persistence/JsonDocumentRepository";
import { JsonAuditLog } from "../src/adapters/persistence/JsonAuditLog";
import { JsonSearchIndex } from "../src/adapters/persistence/JsonSearchIndex";
import { LocalDiskStorage } from "../src/adapters/storage/LocalDiskStorage";

async function main() {
  const file = process.argv[2] ?? "scripts/legacy-sample.json";
  const requests: UploadRequest[] = JSON.parse(fs.readFileSync(file, "utf8"));
  const importer = findUser("sarah")!; // la reprise est faite au nom du service RH

  const uploadDocument = new UploadDocument({
    repository: new JsonDocumentRepository(),
    storage: new LocalDiskStorage(),
    auditLog: new JsonAuditLog(),
    searchIndex: new JsonSearchIndex(),
  });

  for (const request of requests) {
    try {
      const doc = await uploadDocument.execute(importer, request);
      console.log(`✔ importé : ${doc.title}`);
    } catch (e) {
      if (e instanceof DomainError) console.log(`✘ refusé (${e.code}) : ${request.title} — ${e.message}`);
      else throw e;
    }
  }
}

main();
