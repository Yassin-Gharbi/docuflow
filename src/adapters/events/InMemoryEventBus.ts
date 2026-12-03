import type { DomainEvent, EventBus, EventHandler } from "../../ports/EventBus";

// ADAPTATEUR : un bus d'événements dans la mémoire du monolithe.
//
// Ce fichier est FOURNI : lisez-le, vous n'avez pas à l'écrire.
// - publish() rend la main tout de suite : le traitement se fera juste après ;
// - les événements sont traités un par un, dans l'ordre (une file d'attente) ;
// - un abonné qui plante n'empêche pas les autres de recevoir l'événement.
//
// On reste dans UN SEUL programme : des événements ne veulent pas dire des microservices.
// En séance 4, on branchera une vraie file (RabbitMQ) derrière le MÊME port EventBus.
export class InMemoryEventBus implements EventBus {
  private handlers = new Map<DomainEvent["type"], EventHandler[]>();
  private queue: Promise<void> = Promise.resolve();

  subscribe(type: DomainEvent["type"], handler: EventHandler): void {
    this.handlers.set(type, [...(this.handlers.get(type) ?? []), handler]);
  }

  publish(event: DomainEvent): void {
    // On ajoute le traitement à la fin de la file, SANS l'attendre.
    this.queue = this.queue.then(() => this.process(event));
  }

  private async process(event: DomainEvent): Promise<void> {
    for (const handler of this.handlers.get(event.type) ?? []) {
      try {
        await handler(event);
      } catch (e) {
        console.error(`[bus] un abonné à ${event.type} a échoué : ${(e as Error).message}`);
      }
    }
  }

  // Attendre que la file soit vide (utile pour les tests et le bench).
  async whenIdle(): Promise<void> {
    let current: Promise<void>;
    do {
      current = this.queue;
      await current;
    } while (current !== this.queue);
  }
}
