import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;
/** Correos rastreados antes de purgar; por encima de HARD_LIMIT se descartan los más antiguos. */
const MAX_TRACKED = 10_000;
const HARD_LIMIT = 50_000;

/**
 * Bloqueo por cuenta (además del límite por IP del throttler): tras 8 intentos
 * fallidos en 15 minutos, el correo queda bloqueado 15 minutos. En memoria por instancia.
 */
@Injectable()
export class LoginAttemptsService {
  private readonly failures = new Map<string, number[]>();

  assertNotLocked(email: string, now = Date.now()): void {
    const recent = this.recent(email, now);
    if (recent.length >= MAX_FAILURES) {
      throw new HttpException(
        'Demasiados intentos fallidos. Espera 15 minutos e intenta de nuevo.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  registerFailure(email: string, now = Date.now()): void {
    const recent = this.recent(email, now);
    recent.push(now);
    // delete + set para que el Map conserve el orden por última actividad.
    this.failures.delete(email);
    this.failures.set(email, recent);
    if (this.failures.size > MAX_TRACKED) this.prune(now);
  }

  reset(email: string): void {
    this.failures.delete(email);
  }

  /**
   * Libera memoria sin perder los bloqueos vigentes (antes se vaciaba todo el mapa, y probar
   * muchos correos distintos desbloqueaba la cuenta atacada):
   * 1) quita las entradas vencidas; 2) si sigue lleno, las que no están bloqueadas;
   * 3) como último recurso, las de actividad más antigua.
   */
  private prune(now: number): void {
    for (const [email, times] of this.failures) {
      const recent = times.filter((t) => now - t < WINDOW_MS);
      if (recent.length) this.failures.set(email, recent);
      else this.failures.delete(email);
    }
    if (this.failures.size <= MAX_TRACKED) return;
    for (const [email, times] of this.failures) {
      if (times.length < MAX_FAILURES) this.failures.delete(email);
    }
    for (const email of this.failures.keys()) {
      if (this.failures.size <= HARD_LIMIT) break;
      this.failures.delete(email);
    }
  }

  private recent(email: string, now: number): number[] {
    return (this.failures.get(email) ?? []).filter((t) => now - t < WINDOW_MS);
  }
}
