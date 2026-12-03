import type { Document } from "../types";

// PORT : annoncer qu'un fait s'est produit, sans savoir qui va réagir.
// Un événement se nomme au passé : c'est un fait, pas un ordre.
export interface DocumentUploaded {
  type: "DocumentUploaded";
  document: Document;
  content: string;
}

export type DomainEvent = DocumentUploaded;

export type EventHandler = (event: DomainEvent) => Promise<void>;

export interface EventBus {
  publish(event: DomainEvent): void; // rend la main tout de suite
  subscribe(type: DomainEvent["type"], handler: EventHandler): void;
}
