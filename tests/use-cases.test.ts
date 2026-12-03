// Cas d'usage testés avec de faux adaptateurs (tests/fakes.ts).
// Les cas d'usage sont testés avec les faux adaptateurs EN MÉMOIRE de tests/fakes.ts :
// pas de serveur, pas de disque, des tests qui tournent en quelques millisecondes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { UploadDocument } from "../src/application/UploadDocument";
import { ReadDocument } from "../src/application/ReadDocument";
import { DomainError } from "../src/domain/errors";
import { USERS } from "../src/users";
import { FakeRepository, FakeStorage, FakeAuditLog, FakeSearchIndex } from "./fakes";

const user = (id: string) => USERS.find((u) => u.id === id)!;
const contract = {
  title: "Contrat Hugo", department: "hr", confidential: true, concernedEmployee: "hugo",
  mimeType: "application/pdf", content: "Contrat à durée indéterminée",
};

function setup() {
  const deps = { repository: new FakeRepository(), storage: new FakeStorage(), auditLog: new FakeAuditLog(), searchIndex: new FakeSearchIndex() };
  return { ...deps, upload: new UploadDocument(deps), read: new ReadDocument(deps) };
}

async function errorCode(promise: Promise<unknown>) {
  try { await promise; } catch (e) { if (e instanceof DomainError) return e.code; throw e; }
  return undefined;
}

test("UploadDocument enregistre la fiche, le fichier, la trace d'audit et indexe le texte", async () => {
  const s = setup();
  const doc = await s.upload.execute(user("sarah"), contract);

  assert.equal(s.repository.documents.length, 1);
  assert.equal(doc.author, "sarah");
  assert.equal(doc.size, contract.content.length);
  assert.equal(await s.storage.read(doc.fileKey), contract.content);
  assert.deepEqual(s.auditLog.entries.map((e) => e.action), ["UPLOAD"]);
  assert.equal(s.searchIndex.indexed[0]?.documentId, doc.id);
});

test("un dépôt interdit ne laisse AUCUNE trace : le droit est vérifié en premier", async () => {
  const s = setup();
  assert.equal(await errorCode(s.upload.execute(user("lea"), contract)), "FORBIDDEN");
  assert.equal(s.repository.documents.length, 0);
  assert.equal(s.storage.files.size, 0, "aucun fichier ne doit être stocké");
});

test("un dépôt invalide est refusé avant tout stockage", async () => {
  const s = setup();
  assert.equal(await errorCode(s.upload.execute(user("sarah"), { ...contract, mimeType: "application/zip" })), "UNSUPPORTED_TYPE");
  assert.equal(s.storage.files.size, 0);
});

test("ReadDocument renvoie le document et son contenu, et trace la lecture d'un confidentiel", async () => {
  const s = setup();
  const doc = await s.upload.execute(user("sarah"), contract);
  const result = await s.read.execute(user("hugo"), doc.id);
  assert.equal(result.document.id, doc.id);
  assert.equal(result.content, contract.content);
  assert.deepEqual(s.auditLog.entries.map((e) => `${e.action}:${e.who}`), ["UPLOAD:sarah", "READ:hugo"]);
});

test("ReadDocument refuse l'administrateur (FORBIDDEN) et un id inconnu (NOT_FOUND)", async () => {
  const s = setup();
  const doc = await s.upload.execute(user("sarah"), contract);
  assert.equal(await errorCode(s.read.execute(user("admin"), doc.id)), "FORBIDDEN");
  assert.equal(await errorCode(s.read.execute(user("sarah"), "unknown")), "NOT_FOUND");
});
