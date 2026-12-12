/** Source of "now". Injected so time-dependent rules can be tested deterministically. */
export interface Clock {
  now(): Date;
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
