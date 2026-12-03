// Règles métier pures : aucun serveur, aucun disque.
// Ces tests n'utilisent NI Express, NI le disque : c'est tout l'intérêt.

import { test } from "node:test";
import assert from "node:assert/strict";
import { validateUploadRequest, checkUploadPermission, canRead } from "../src/domain/rules";
import { DomainError } from "../src/domain/errors";
import { USERS } from "../src/users";
import type { Document, UploadRequest } from "../src/types";

const user = (id: string) => USERS.find((u) => u.id === id)!;

const contract: UploadRequest = {
  title: "Contrat Hugo", department: "hr", confidential: true, concernedEmployee: "hugo",
  mimeType: "application/pdf", content: "CDI",
};
const notes: UploadRequest = {
  title: "CR réunion", department: "sales", confidential: false, mimeType: "text/plain", content: "Objectifs",
};

function errorCode(fn: () => void): string | undefined {
  try { fn(); } catch (e) { if (e instanceof DomainError) return e.code; throw e; }
  return undefined;
}

test("validateUploadRequest accepte une demande correcte", () => {
  assert.equal(errorCode(() => validateUploadRequest(contract)), undefined);
});

test("validateUploadRequest refuse : titre vide, type, taille, confidentiel sans salarié", () => {
  assert.equal(errorCode(() => validateUploadRequest({ ...notes, title: "  " })), "INVALID");
  assert.equal(errorCode(() => validateUploadRequest({ ...notes, mimeType: "application/zip" })), "UNSUPPORTED_TYPE");
  assert.equal(errorCode(() => validateUploadRequest({ ...notes, content: "x".repeat(2_000_001) })), "TOO_LARGE");
  assert.equal(errorCode(() => validateUploadRequest({ ...contract, concernedEmployee: undefined })), "INVALID");
});

test("checkUploadPermission : RH peut déposer un confidentiel, pas une salariée", () => {
  assert.equal(errorCode(() => checkUploadPermission(user("sarah"), contract)), undefined);
  assert.equal(errorCode(() => checkUploadPermission(user("lea"), contract)), "FORBIDDEN");
});

test("checkUploadPermission : on range dans son service, l'auditrice ne dépose pas", () => {
  assert.equal(errorCode(() => checkUploadPermission(user("lea"), notes)), undefined);
  assert.equal(errorCode(() => checkUploadPermission(user("lea"), { ...notes, department: "hr" })), "FORBIDDEN");
  assert.equal(errorCode(() => checkUploadPermission(user("audrey"), notes)), "FORBIDDEN");
});

const contractDoc: Document = {
  id: "d1", title: "Contrat Hugo", department: "hr", confidential: true, concernedEmployee: "hugo",
  mimeType: "application/pdf", size: 3, author: "sarah", uploadedAt: "2026-10-22T09:00:00Z", fileKey: "f1",
};
const salesDoc: Document = { ...contractDoc, id: "d2", department: "sales", confidential: false, concernedEmployee: undefined };

test("canRead : document confidentiel → RH et salarié concerné uniquement", () => {
  assert.equal(canRead(user("sarah"), contractDoc), true);
  assert.equal(canRead(user("hugo"), contractDoc), true);
  assert.equal(canRead(user("lea"), contractDoc), false);
  assert.equal(canRead(user("admin"), contractDoc), false, "gérer n'est pas lire");
});

test("canRead : document non confidentiel → membres du service, sauf l'auditrice", () => {
  assert.equal(canRead(user("lea"), salesDoc), true);
  assert.equal(canRead(user("marc"), salesDoc), true);
  assert.equal(canRead(user("sarah"), salesDoc), false);
  assert.equal(canRead(user("audrey"), salesDoc), false);
});
