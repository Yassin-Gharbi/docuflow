import path from "node:path";

// Dossier où DocuFlow range ses fichiers de données (JSON) et les fichiers déposés.
// Les tests et le bench utilisent un dossier temporaire via DOCUFLOW_DATA_DIR.
export function dataDir(): string {
  return process.env.DOCUFLOW_DATA_DIR ?? path.join(process.cwd(), "data");
}

// Temps simulé de l'extraction du texte d'un document (comme un OCR), en millisecondes.
export const INDEXING_DELAY_MS = Number(process.env.DOCUFLOW_INDEXING_DELAY_MS ?? 25);
