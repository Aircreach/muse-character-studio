// server/src/adapters/muse/factory.ts — [Factory + Registry Pattern]
// Allows registering and selecting MuseRuntimeProvider implementations by mode ('local' | 'online' | custom).

import { createLocalMuseProvider } from './local-provider'
import type { MuseRuntimeProvider } from './provider'

export interface MuseProviderFactoryOptions {
  projectRoot: string
}

export type MuseProviderCreator = (options: MuseProviderFactoryOptions) => MuseRuntimeProvider

export class MuseProviderFactory {
  private readonly creators = new Map<string, MuseProviderCreator>()

  constructor() {
    this.register('local', ({ projectRoot }) => createLocalMuseProvider(projectRoot))
  }

  register(kind: string, creator: MuseProviderCreator): this {
    this.creators.set(kind, creator)
    return this
  }

  create(kind: string, options: MuseProviderFactoryOptions): MuseRuntimeProvider {
    const creator = this.creators.get(kind)
    if (!creator) {
      throw new Error(`Unsupported MuseRuntimeProvider kind: ${kind}`)
    }
    return creator(options)
  }
}

export const defaultMuseProviderFactory = new MuseProviderFactory()
