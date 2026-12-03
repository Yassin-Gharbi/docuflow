import type { Notifier } from "../../ports/Notifier";

// ADAPTATEUR de démonstration : il « envoie » le message dans la console.
// Un vrai adaptateur (EmailNotifier, SmsNotifier…) implémenterait le même port.
export class ConsoleNotifier implements Notifier {
  async notify(userId: string, message: string): Promise<void> {
    if (process.env.DOCUFLOW_QUIET) return; // le bench et les tests coupent l'affichage
    console.log(`📧 [to ${userId}] ${message}`);
  }
}
