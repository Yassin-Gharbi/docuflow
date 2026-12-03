// PORT : prévenir une personne. Par e-mail, SMS, Slack… le métier n'a pas à le savoir.
export interface Notifier {
  notify(userId: string, message: string): Promise<void>;
}
