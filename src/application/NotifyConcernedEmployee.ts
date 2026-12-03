import type { DocumentUploaded } from "../ports/EventBus";
import type { Notifier } from "../ports/Notifier";

// CAS D'USAGE déclenché par un événement : prévenir le salarié concerné par un document.
// Il ne sera PAS appelé par UploadDocument : il réagit à l'événement DocumentUploaded.
export class NotifyConcernedEmployee {
  constructor(private readonly deps: { notifier: Notifier }) {}

  async handle(event: DocumentUploaded): Promise<void> {
    // 1. Le salarié concerné
    const employee = event.document.concernedEmployee;

    // 2. Personne n'est concerné : rien à faire
    if (!employee) return;

    // 3. Sinon, on le prévient
    await this.deps.notifier.notify(
      employee,
      `Un nouveau document vous concerne : ${event.document.title}`,
    );
  }
}