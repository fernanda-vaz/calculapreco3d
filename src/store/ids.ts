/** New identifier for a saved piece, a channel or a fee tier. */
export function createId(): string {
  return crypto.randomUUID();
}
