// Les erreurs du métier. Elles ne connaissent rien du HTTP :
// c'est l'adaptateur HTTP (le contrôleur) qui les traduit en codes 400, 403, 404…

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "INVALID"
  | "TOO_LARGE"
  | "UNSUPPORTED_TYPE"
  | "NOT_FOUND";

export class DomainError extends Error {
  constructor(public readonly code: ErrorCode, message: string) {
    super(message);
    this.name = "DomainError";
  }
}
