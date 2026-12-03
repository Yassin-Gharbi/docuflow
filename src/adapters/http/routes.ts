import express, { type NextFunction, type Request, type Response } from "express";
import { DomainError, type ErrorCode } from "../../domain/errors";
import { findUser } from "../../users";
import type { User } from "../../types";
import type { UploadDocument } from "../../application/UploadDocument";
import type { ReadDocument } from "../../application/ReadDocument";
import type { SearchDocuments } from "../../application/SearchDocuments";
import type { GetAuditLog } from "../../application/GetAuditLog";
import { auditLogView, documentListView, documentView, documentWithContentView, errorView, listPage } from "./views";

// ADAPTATEUR HTTP : il traduit HTTP → cas d'usage → HTTP. Il ne contient plus aucune règle métier.

const HTTP_STATUS: Record<ErrorCode, number> = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INVALID: 400,
  TOO_LARGE: 413,
  UNSUPPORTED_TYPE: 415,
};

function currentUser(req: Request): User {
  const user = findUser(req.header("x-user-id"));
  if (!user) throw new DomainError("UNAUTHENTICATED", "En-tête x-user-id manquant ou inconnu");
  return user;
}

// Évite de répéter try/catch dans chaque route
const route = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

interface UseCases {
  uploadDocument: UploadDocument;
  readDocument: ReadDocument;
  searchDocuments: SearchDocuments;
  getAuditLog: GetAuditLog;
}

export function httpRoutes(useCases: UseCases) {
  const r = express.Router();

  // Sonde de santé : utilisée par le pipeline CI pour vérifier que le conteneur démarre
  r.get("/health", (_req, res) => void res.json({ status: "ok" }));

  r.post("/documents", route(async (req, res) => {
    const doc = await useCases.uploadDocument.execute(currentUser(req), req.body);
    res.status(201).json(documentView(doc));
  }));

  r.get("/documents", route(async (req, res) => {
    const docs = await useCases.searchDocuments.execute(currentUser(req), String(req.query.q ?? ""));
    res.json(documentListView(docs));
  }));

  r.get("/documents/:id", route(async (req, res) => {
    const { document, content } = await useCases.readDocument.execute(currentUser(req), req.params.id);
    res.json(documentWithContentView(document, content));
  }));

  r.get("/audit", route(async (req, res) => {
    res.json(auditLogView(await useCases.getAuditLog.execute(currentUser(req))));
  }));

  r.get("/", route(async (req, res) => {
    const user = findUser(String(req.query.user ?? ""));
    if (!user) return void res.status(401).send("Ajoutez ?user=lea (ou sarah, marc…) à l'adresse");
    res.type("html").send(listPage(user.name, await useCases.searchDocuments.execute(user, "")));
  }));

  // Traduction des erreurs métier en codes HTTP
  r.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof DomainError) return void res.status(HTTP_STATUS[err.code]).json(errorView(err.code, err.message));
    console.error(err);
    res.status(500).json(errorView("INTERNAL_ERROR", "Erreur inattendue"));
  });

  return r;
}
