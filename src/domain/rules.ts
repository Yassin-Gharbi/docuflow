import { DomainError } from "./errors";
import { ALLOWED_TYPES, MAX_SIZE, type Document, type UploadRequest, type User } from "../types";

// LE CŒUR MÉTIER : des règles pures. Pas d'Express, pas de fichiers, pas de base de données.
// Elles se lisent comme le message du client et se testent en quelques millisecondes.

export function validateUploadRequest(request: UploadRequest): void {
  if (!request.title || request.title.trim() === "") {
    throw new DomainError("INVALID", "Le titre est obligatoire");
  }
  if (!(ALLOWED_TYPES as readonly string[]).includes(request.mimeType)) {
    throw new DomainError("UNSUPPORTED_TYPE", `Type ${request.mimeType} non accepté`);
  }
  if ((request.content ?? "").length > MAX_SIZE) {
    throw new DomainError("TOO_LARGE", "Fichier trop volumineux");
  }
  if (request.confidential && !request.concernedEmployee) {
    throw new DomainError("INVALID", "Un document confidentiel doit indiquer le salarié concerné");
  }
}

export function checkUploadPermission(user: User, request: UploadRequest): void {
  if (user.role === "AUDITOR") {
    throw new DomainError("FORBIDDEN", "Un auditeur ne dépose pas de documents");
  }
  if (request.confidential && user.role !== "HR") {
    throw new DomainError("FORBIDDEN", "Seul le service RH dépose des documents confidentiels");
  }
  if (!request.confidential && request.department !== user.department && user.role !== "HR") {
    throw new DomainError("FORBIDDEN", "On ne range un document que dans le dossier de son service");
  }
}

// Une seule définition de « qui peut lire quoi », utilisée partout (lecture ET recherche).
export function canRead(user: User, doc: Document): boolean {
  if (doc.confidential) {
    return user.role === "HR" || user.id === doc.concernedEmployee;
  }
  return user.role !== "AUDITOR" && user.department === doc.department;
}
