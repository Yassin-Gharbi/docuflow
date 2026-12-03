import type { AuditEntry } from "../../types";
import type { AuditLog } from "../../ports/AuditLog";
import { readJson, writeJson } from "./jsonFile";

export class JsonAuditLog implements AuditLog {
  async record(entry: AuditEntry) {
    const entries = readJson<AuditEntry[]>("audit.json", []);
    entries.push(entry);
    writeJson("audit.json", entries);
  }
  async findAll() {
    return readJson<AuditEntry[]>("audit.json", []);
  }
}
