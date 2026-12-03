import type { AuditEntry, Document } from "../../types";

// Les VUES du MVC sont toujours là : elles font maintenant partie de l'adaptateur HTTP.

export function documentView(doc: Document) {
  return {
    id: doc.id,
    title: doc.title,
    department: doc.department,
    confidential: doc.confidential,
    concernedEmployee: doc.concernedEmployee ?? null,
    mimeType: doc.mimeType,
    size: doc.size,
    author: doc.author,
    uploadedAt: doc.uploadedAt,
  };
}

export function documentWithContentView(doc: Document, content: string) {
  return { ...documentView(doc), content };
}

export function documentListView(docs: Document[]) {
  return { total: docs.length, results: docs.map(documentView) };
}

export function auditLogView(entries: AuditEntry[]) {
  return { total: entries.length, entries };
}

export function errorView(code: string, message: string) {
  return { error: { code, message } };
}

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function listPage(userName: string, docs: Document[]): string {
  const rows = docs
    .map((d) => `<tr><td>${escape(d.title)}</td><td>${escape(d.department)}</td><td>${d.confidential ? "oui" : "non"}</td><td>${d.uploadedAt.slice(0, 10)}</td></tr>`)
    .join("");
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>DocuFlow</title>
<style>body{font-family:system-ui;margin:2rem;color:#1B2A41}table{border-collapse:collapse}td,th{padding:.4rem .8rem;border-bottom:1px solid #ddd;text-align:left}</style></head>
<body><h1>DocuFlow</h1><p>Connecté·e : <b>${escape(userName)}</b> · ${docs.length} document(s) visible(s)</p>
<table><tr><th>Titre</th><th>Service</th><th>Confidentiel</th><th>Déposé le</th></tr>${rows}</table></body></html>`;
}
