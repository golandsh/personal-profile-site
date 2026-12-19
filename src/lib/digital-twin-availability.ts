import { useSyncExternalStore } from "react";

type Listener = () => void;

/**
 * Module-level state instead of an event, so components that mount later
 * (for example after client-side navigation) still see the current value.
 */
let isAvailable = true;
const listeners = new Set<Listener>();

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setDigitalTwinAvailability(available: boolean): void {
  if (available === isAvailable) {
    return;
  }
  isAvailable = available;
  for (const listener of listeners) {
    listener();
  }
}

export function useDigitalTwinAvailability(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isAvailable,
    () => true,
  );
}
