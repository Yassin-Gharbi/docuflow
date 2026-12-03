// Simule la fin de mois : le logiciel de paie dépose 450 fiches de paie, une par une.
// Lancez : npm run bench
//
// On mesure :
//  1. le temps de réponse moyen d'un dépôt (ce que ressent le logiciel de paie) ;
//  2. combien de fiches sont déjà trouvables par la recherche quand le dernier dépôt est terminé ;
//  3. le temps qu'il faut pour que toutes les fiches soient trouvables.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";

const PAYSLIP_COUNT = Number(process.env.PAYSLIP_COUNT ?? 450);

async function main() {
  process.env.DOCUFLOW_QUIET = "1";
  process.env.DOCUFLOW_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "docuflow-bench-"));

  const { createApp } = await import("../src/app");
  const server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  async function countSearchable(): Promise<number> {
    const r = await fetch(`${url}/documents?q=bulletin`, { headers: { "x-user-id": "sarah" } });
    return (await r.json()).total;
  }

  console.log(`\nMonth end: uploading ${PAYSLIP_COUNT} payslips…\n`);
  const start = performance.now();
  const durations: number[] = [];

  for (let i = 1; i <= PAYSLIP_COUNT; i++) {
    const t0 = performance.now();
    const r = await fetch(`${url}/documents`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-user-id": "payroll-software" },
      body: JSON.stringify({
        title: `Fiche de paie octobre 2026 — salarié ${i}`,
        department: "hr",
        confidential: true,
        concernedEmployee: `employee-${i}`,
        mimeType: "application/pdf",
        content: `Bulletin de salaire numéro ${i}. Net à payer : ${2000 + i} euros.`,
      }),
    });
    if (r.status !== 201) throw new Error(`Upload ${i} rejected: ${r.status} ${await r.text()}`);
    durations.push(performance.now() - t0);
    if (i % 50 === 0) process.stdout.write(`  ${i} payslips uploaded\n`);
  }

  const uploadsDone = performance.now();
  const searchableRightAway = await countSearchable();

  let searchable = searchableRightAway;
  while (searchable < PAYSLIP_COUNT && performance.now() - uploadsDone < 60_000) {
    await new Promise((r) => setTimeout(r, 100));
    searchable = await countSearchable();
  }
  const indexingDone = performance.now();

  const average = durations.reduce((a, b) => a + b, 0) / durations.length;
  console.log("\n──────────── Results ────────────");
  console.log(`Average upload response time : ${average.toFixed(1)} ms`);
  console.log(`Total upload duration        : ${((uploadsDone - start) / 1000).toFixed(1)} s`);
  console.log(`Searchable when uploads end  : ${searchableRightAway} / ${PAYSLIP_COUNT}`);
  console.log(`All searchable after         : ${((indexingDone - start) / 1000).toFixed(1)} s`);
  console.log("─────────────────────────────────\n");

  server.close();
  process.exit(0);
}

main();
