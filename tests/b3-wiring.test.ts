// ÉTAPE B3 — Le bus est branché dans app.ts : le dépôt ne fait plus attendre
// Lancez : npm run test:b3
//
// Ici, l'indexation est volontairement LENTE (300 ms, comme un gros OCR).
// Si elle se fait encore pendant la requête, le dépôt prend plus de 300 ms : le test échoue.

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDocuFlow, eventually, MEETING_NOTES } from "./helpers";

let api: Awaited<ReturnType<typeof startDocuFlow>>;
before(async () => { api = await startDocuFlow({ indexingDelayMs: 300 }); });
after(async () => { await api.close(); });

test("le dépôt répond en moins de 150 ms, même si l'indexation prend 300 ms", async () => {
  const start = performance.now();
  const r = await api.call("POST", "/documents", "marc", MEETING_NOTES);
  const duration = performance.now() - start;
  assert.equal(r.status, 201);
  assert.ok(duration < 150, `le dépôt a pris ${duration.toFixed(0)} ms : l'indexation est-elle encore dans la requête ?`);
});

test("le document devient trouvable un peu après (cohérence à terme)", async () => {
  const found = await eventually(async () => (await api.call("GET", "/documents?q=lyonnaise", "marc")).body.total === 1);
  assert.ok(found, "le document n'est jamais devenu trouvable : l'index est-il abonné à DocumentUploaded ?");
});
