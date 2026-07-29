export abstract class CodedError extends Error {
  abstract readonly code: string;
}

export class InvalidEmailError extends CodedError {
  readonly code = 'INVALID_EMAIL';
  constructor() {
    super('O endereço de e-mail é inválido');
  }
}

export class InvalidUserError extends CodedError {
  readonly code = 'INVALID_USER';
  constructor() {
    super('Os dados do usuário são inválidos');
  }
}

export class InvalidPasswordError extends CodedError {
  readonly code = 'INVALID_PASSWORD';
  constructor() {
    super('A senha não atende à política de segurança');
  }
}

export class UserEmailAlreadyExistsError extends CodedError {
  readonly code = 'USER_EMAIL_ALREADY_EXISTS';
  constructor() {
    super('Um usuário com este e-mail já existe');
  }
}

export class InvalidCredentialsError extends CodedError {
  readonly code = 'INVALID_CREDENTIALS';
  constructor() {
    super('E-mail ou senha inválidos');
  }
}

export class ResourceNotFoundError extends CodedError {
  readonly code = 'RESOURCE_NOT_FOUND';
  constructor() {
    super('Recurso não encontrado');
  }
}

export class CountrySyncAlreadyRunningError extends CodedError {
  readonly code = 'COUNTRY_SYNC_ALREADY_RUNNING';
  constructor() {
    super('A sincronização de países já está em execução');
  }
}
