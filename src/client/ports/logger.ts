/** Minimal logger seam so domain code never touches the console directly. */

export interface Logger {
  warn(message: string, error?: unknown): void
  error(message: string, error?: unknown): void
}
