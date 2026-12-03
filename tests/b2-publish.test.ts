// ÉTAPE B2 — UploadDocument publie un événement au lieu d'indexer
// Lancez : npm run test:b2

import { test } from "node:test";
import assert from "node:assert/strict";
import { UploadDocument } from "../src/application/UploadDocument";
import { USERS } from "../src/users";
import { FakeRepository, FakeStorage, FakeAuditLog, FakeSearchIndex, FakeEventBus } from "./fakes";

const sarah = USERS.find((u) => u.id === "sarah")!;
const payslip = {
  title: "Fiche de paie octobre — Hugo", department: "hr", confidential: true, concernedEmployee: "hugo",
  mimeType: "application/pdf", content: "Net à payer : 2 450 euros",
};

function setup() {
  const deps = {
    repository: new FakeRepository(), storage: new FakeStorage(), auditLog: new FakeAuditLog(),
    searchIndex: new FakeSearchIndex(), eventBus: new FakeEventBus(),
  };
  return { deps, upload: new UploadDocument(deps) };
}

test("avec un bus, UploadDocument publie DocumentUploaded (le document + son contenu)", async () => {
  const { deps, upload } = setup();
  const doc = await upload.execute(sarah, payslip);
  assert.equal(deps.eventBus.published.length, 1, "un seul événement doit être publié");
  const event = deps.eventBus.published[0];
  assert.equal(event.type, "DocumentUploaded");
  assert.equal(event.document.id, doc.id);
  assert.equal(event.content, payslip.content);
});

test("avec un bus, UploadDocument n'indexe plus lui-même (ce sera le travail d'un abonné)", async () => {
  const { deps, upload } = setup();
  await upload.execute(sarah, payslip);
  assert.equal(deps.searchIndex.indexed.length, 0);
});

test("l'audit, lui, reste fait PENDANT la requête (obligation du client)", async () => {
  const { deps, upload } = setup();
  await upload.execute(sarah, payslip);
  assert.deepEqual(deps.auditLog.entries.map((e) => e.action), ["UPLOAD"]);
});

test("un dépôt refusé ne publie rien", async () => {
  const { deps, upload } = setup();
  const lea = USERS.find((u) => u.id === "lea")!;
  await assert.rejects(upload.execute(lea, payslip));
  assert.equal(deps.eventBus.published.length, 0);
});
