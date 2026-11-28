// server/src/core/errors.ts — Structured domain & action error hierarchy.

export class ActionError extends Error {
  readonly code: string
  constructor(message: string, code = 'ACTION_ERROR') {
    super(message)
    this.name = 'ActionError'
    this.code = code
  }
}

export class ValidationError extends ActionError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR')
    this.name = 'ValidationError'
  }
}

export class NotFoundError extends ActionError {
  constructor(message: string) {
    super(message, 'NOT_FOUND')
    this.name = 'NotFoundError'
  }
}

export class ConflictError extends ActionError {
  constructor(message: string) {
    super(message, 'CONFLICT')
    this.name = 'ConflictError'
  }
}

export function fail(message: string): never {
  throw new ActionError(message)
}
