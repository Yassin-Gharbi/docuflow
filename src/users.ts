import type { User } from "./types";

// Comptes de démonstration. L'authentification n'est pas le sujet de l'atelier :
// on s'identifie avec l'en-tête HTTP « x-user-id: <id> ».
export const USERS: User[] = [
  { id: "lea", name: "Léa Martin", role: "EMPLOYEE", department: "sales" },
  { id: "hugo", name: "Hugo Bernard", role: "EMPLOYEE", department: "sales" },
  { id: "marc", name: "Marc Petit", role: "MANAGER", department: "sales" },
  { id: "sarah", name: "Sarah Leroy", role: "HR", department: "hr" },
  { id: "payroll-software", name: "Logiciel de paie", role: "HR", department: "hr" },
  { id: "admin", name: "Admin système", role: "ADMIN", department: "it" },
  { id: "audrey", name: "Audrey Moreau", role: "AUDITOR", department: "audit" },
];

export function findUser(id: string | undefined): User | undefined {
  return USERS.find((u) => u.id === id);
}
