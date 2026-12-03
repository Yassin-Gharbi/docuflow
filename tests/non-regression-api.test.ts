// FILET DE SÉCURITÉ : ces tests appellent l'API comme un vrai client.
// Ils passent AVANT le refactoring… et doivent toujours passer APRÈS.
// Lancez : npm run test:non-regression

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDocuFlow, HUGO_CONTRACT, MEETING_NOTES, eventually } from "./helpers";

let api: Awaited<ReturnType<typeof startDocuFlow>>;
let contractId: string;

before(async () => { api = await startDocuFlow(); });
after(async () => { await api.close(); });

test("sans en-tête x-user-id, on obtient 401", async () => {
  const r = await api.call("GET", "/documents");
  assert.equal(r.status, 401);
  assert.equal(r.body.error.code, "UNAUTHENTICATED");
});

test("une personne RH dépose un contrat confidentiel : 201", async () => {
  const r = await api.call("POST", "/documents", "sarah", HUGO_CONTRACT);
  assert.equal(r.status, 201);
  assert.equal(r.body.title, HUGO_CONTRACT.title);
  assert.equal(r.body.author, "sarah");
  assert.equal(r.body.content, undefined, "le dépôt ne renvoie pas le contenu");
  contractId = r.body.id;
});

test("le salarié concerné peut lire son contrat", async () => {
  const r = await api.call("GET", `/documents/${contractId}`, "hugo");
  assert.equal(r.status, 200);
  assert.match(r.body.content, /durée indéterminée/);
});

test("une autre salariée ne peut pas lire ce contrat : 403", async () => {
  const r = await api.call("GET", `/documents/${contractId}`, "lea");
  assert.equal(r.status, 403);
});

test("l'administrateur gère les comptes mais ne lit pas les contrats : 403", async () => {
  const r = await api.call("GET", `/documents/${contractId}`, "admin");
  assert.equal(r.status, 403);
});

test("la recherche trouve un mot du contenu, seulement pour qui a le droit de lire", async () => {
  // « eventually » : avec des événements, l'indexation se termine un peu après le dépôt
  const found = await eventually(async () => (await api.call("GET", "/documents?q=indéterminée", "sarah")).body.total === 1);
  assert.ok(found, "le contrat de Hugo doit devenir trouvable par les RH");
  const lea = await api.call("GET", "/documents?q=indéterminée", "lea");
  assert.equal(lea.body.total, 0);
});

test("l'auditrice voit le dépôt et la lecture du document confidentiel", async () => {
  const r = await api.call("GET", "/audit", "audrey");
  assert.equal(r.status, 200);
  const actions = r.body.entries.filter((e: any) => e.documentId === contractId).map((e: any) => `${e.action}:${e.who}`);
  assert.deepEqual(actions, ["UPLOAD:sarah", "READ:hugo"]);
});

test("seule l'auditrice consulte le journal d'audit : 403 pour les autres", async () => {
  const r = await api.call("GET", "/audit", "admin");
  assert.equal(r.status, 403);
});

test("une salariée dépose un compte rendu dans son service : 201", async () => {
  const r = await api.call("POST", "/documents", "lea", MEETING_NOTES);
  assert.equal(r.status, 201);
});

test("refus : type non supporté (415), trop gros (413), confidentiel sans salarié (400)", async () => {
  assert.equal((await api.call("POST", "/documents", "lea", { ...MEETING_NOTES, mimeType: "application/zip" })).status, 415);
  assert.equal((await api.call("POST", "/documents", "lea", { ...MEETING_NOTES, content: "x".repeat(2_000_001) })).status, 413);
  assert.equal((await api.call("POST", "/documents", "sarah", { ...HUGO_CONTRACT, concernedEmployee: undefined })).status, 400);
});

test("refus de dépôt : salariée qui dépose un confidentiel, auditrice, autre service (403)", async () => {
  assert.equal((await api.call("POST", "/documents", "lea", HUGO_CONTRACT)).status, 403);
  assert.equal((await api.call("POST", "/documents", "audrey", MEETING_NOTES)).status, 403);
  assert.equal((await api.call("POST", "/documents", "lea", { ...MEETING_NOTES, department: "hr" })).status, 403);
});

test("document inexistant : 404", async () => {
  const r = await api.call("GET", "/documents/does-not-exist", "sarah");
  assert.equal(r.status, 404);
});
