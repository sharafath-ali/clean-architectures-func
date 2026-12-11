/**
 * Tiny functional Result type (Either pattern) for explicit error handling.
 * Avoids throwing exceptions for expected domain/validation failures.
 */

export const ok = (value) => Object.freeze({ ok: true, value });

export const err = (error) => Object.freeze({ ok: false, error });

export const mapResult = (result, fn) =>
  result.ok ? ok(fn(result.value)) : result;

export const flatMapResult = (result, fn) =>
  result.ok ? fn(result.value) : result;
