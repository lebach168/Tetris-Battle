/** Minimal "something changed" signal shared by the game classes and React. */
export class Emitter {
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  protected emit() {
    this.listeners.forEach((listener) => listener());
  }
}
