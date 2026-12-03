import type { AuditEntry } from "../types";

// PORT : garder la trace de qui a fait quoi (obligation d'audit du client).
export interface AuditLog {
  record(entry: AuditEntry): Promise<void>;
  findAll(): Promise<AuditEntry[]>;
}
