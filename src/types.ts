// Les types partagés de DocuFlow. Ils ne changent pas pendant l'atelier.

export type Role = "EMPLOYEE" | "HR" | "MANAGER" | "ADMIN" | "AUDITOR";

export interface User {
  id: string;
  name: string;
  role: Role;
  department: string;
}

export const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "text/plain",
] as const;

export const MAX_SIZE = 2_000_000; // en caractères, pour simplifier

// Ce que l'utilisateur envoie quand il dépose un document.
export interface UploadRequest {
  title: string;
  department: string;
  confidential: boolean;
  concernedEmployee?: string; // obligatoire si le document est confidentiel
  mimeType: string;
  content: string; // le texte du document (simplification : pas de vrai fichier binaire)
}

// La fiche d'un document enregistré.
export interface Document {
  id: string;
  title: string;
  department: string;
  confidential: boolean;
  concernedEmployee?: string;
  mimeType: string;
  size: number;
  author: string;
  uploadedAt: string; // date ISO
  fileKey: string; // où retrouver le fichier dans le stockage
}

export interface AuditEntry {
  at: string;
  who: string;
  action: "UPLOAD" | "READ";
  documentId: string;
}
