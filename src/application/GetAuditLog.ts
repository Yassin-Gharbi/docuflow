import { DomainError } from "../domain/errors";
import type { AuditEntry, User } from "../types";
import type { AuditLog } from "../ports/AuditLog";

export class GetAuditLog {
  constructor(private readonly deps: { auditLog: AuditLog }) {}

  async execute(user: User): Promise<AuditEntry[]> {
    if (user.role !== "AUDITOR") throw new DomainError("FORBIDDEN", "Réservé aux auditeurs");
    return this.deps.auditLog.findAll();
  }
}
