/** Structural Host services used by this plugin (no runtime imports of DSH packages). */

export interface HostLogger {
  info?(message: string, ...args: unknown[]): void
  warn(message: string, ...args: unknown[]): void
  error(message: string, ...args: unknown[]): void
}

export interface HostDomainGlobal {
  get(): unknown
  set(value: unknown): Promise<void>
}

export interface HostDomain {
  readonly global: HostDomainGlobal
  close(): Promise<void>
}

export interface HostStorageDomain {
  open(spec: unknown): Promise<HostDomain>
}

export interface HostFetchRoute {
  readonly path: string
  readonly methods: readonly ('GET' | 'HEAD' | 'POST')[]
  readonly requestBody: 'buffered' | 'streaming'
  readonly fetch: (request: Request) => Promise<Response>
}

export interface HostConnection {
  readonly fetch: {
    register(route: HostFetchRoute): () => Promise<void> | void
  }
}

export interface HostToolRunContext {
  readonly agent?: { readonly id?: string }
  readonly signal?: AbortSignal
}

export interface HostToolDefinition {
  readonly name: string
  readonly description: string
  readonly parameters: Record<string, unknown>
  readonly output: {
    readonly schema: Record<string, unknown>
    render(args: unknown, value: unknown): readonly { type: 'text'; text: string }[]
  }
  execute(args: unknown, exec: HostToolRunContext): Promise<unknown>
}

export interface HostTools {
  register(definition: HostToolDefinition): () => void
}

export interface HostWorkspace {
  readonly id: string
  readonly title: string
  readonly sessionIds: readonly string[]
}

export interface HostWorkspaceRegistry {
  list(): readonly HostWorkspace[]
}

export interface HostSettings {
  configure(presentation: { auto?: boolean }, owner?: unknown): () => void
}

export interface HostScope {
  readonly storageDomain?: HostStorageDomain
  readonly connection?: HostConnection
  readonly tools?: HostTools
  readonly workspaceRegistry?: HostWorkspaceRegistry
  readonly settings?: HostSettings
  effect(run: () => (() => void | Promise<void>) | void, label?: string): void
}

export interface HostContext extends HostScope {
  readonly fiber: unknown
  readonly logger: HostLogger
  inject(services: readonly string[], callback: (scope: HostScope) => void): void
}

/** Resolved Cordis Config wrapper: volatile fields expose get() and plain fields hold values. */
export type HostConfig = Readonly<Record<string, unknown>>
