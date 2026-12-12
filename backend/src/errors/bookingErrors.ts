import { ConflictError } from './AppError';

export class SoldOutError extends ConflictError {
  constructor() {
    super('This event is sold out', 'SOLD_OUT');
  }
}
export class InsufficientSeatsError extends ConflictError {
  constructor(available: number) {
    super(`Only ${available} seat(s) left`, 'INSUFFICIENT_SEATS');
  }
}
export class EventStartedError extends ConflictError {
  constructor(message = 'This event has already started') {
    super(message, 'EVENT_STARTED');
  }
}
export class AlreadyCancelledError extends ConflictError {
  constructor() {
    super('This booking is already cancelled', 'ALREADY_CANCELLED');
  }
}
