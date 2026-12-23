export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = 'INTERNAL_ERROR',
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'The request is invalid.', details?: unknown) {
    super(message, 400, 'BAD_REQUEST', details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Sign in to continue.') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have access to this resource.') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'The requested resource was not found.') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message = 'The request conflicts with the current state.', code = 'CONFLICT') {
    super(message, 409, code);
  }
}

export class ConfigurationError extends AppError {
  constructor(message: string) {
    super(message, 503, 'CONFIGURATION_ERROR');
  }
}

export class ExternalServiceError extends AppError {
  constructor(message: string, statusCode = 502, code = 'EXTERNAL_SERVICE_ERROR') {
    super(message, statusCode, code);
  }
}

export class BudgetExceededError extends AppError {
  constructor(message = 'The research budget for this depth was reached.') {
    super(message, 429, 'BUDGET_EXCEEDED');
  }
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'Unknown error';
}

export function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002';
}
