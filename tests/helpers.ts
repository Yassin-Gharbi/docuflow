import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";

// Démarre DocuFlow sur un port libre, avec un dossier de données temporaire et vide.
export async function startDocuFlow(options: { indexingDelayMs?: number } = {}) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "docuflow-test-"));
  process.env.DOCUFLOW_DATA_DIR = folder;
  process.env.DOCUFLOW_INDEXING_DELAY_MS = String(options.indexingDelayMs ?? 1);
  process.env.DOCUFLOW_QUIET = "1";
  const { createApp } = await import("../src/app");
  const server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  async function call(method: string, urlPath: string, userId?: string, body?: unknown) {
    const response = await fetch(url + urlPath, {
      method,
      headers: {
        "content-type": "application/json",
        ...(userId ? { "x-user-id": userId } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  }

  return {
    call,
    close: () => new Promise((r) => server.close(r)),
  };
}

// Réessaie une vérification pendant au plus 2 secondes.
// Avec des événements, un document devient trouvable « un peu après » : c'est la cohérence à terme.
export async function eventually(check: () => Promise<boolean>, timeoutMs = 2000): Promise<boolean> {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await check()) return true;
    await new Promise((r) => setTimeout(r, 20));
  }
  return check();
}

export const HUGO_CONTRACT = {
  title: "Contrat de travail Hugo Bernard",
  department: "hr",
  confidential: true,
  concernedEmployee: "hugo",
  mimeType: "application/pdf",
  content: "Contrat à durée indéterminée. Poste : commercial terrain. Salaire annuel : 38 000 euros.",
};

export const MEETING_NOTES = {
  title: "Compte rendu réunion commerciale",
  department: "sales",
  confidential: false,
  mimeType: "text/plain",
  content: "Objectifs du trimestre : prospection région lyonnaise.",
};
