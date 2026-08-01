// src/bot/services/registration-state.service.ts
//
// Ro'yxatdan o'tish jarayonini (telefon -> lokatsiya) kuzatib boruvchi
// oddiy, xotirada saqlanadigan holat xizmati. Telegraf sahna (scene)
// mexanizmi o'rniga shu yondashuv ishlatildi — bu soddaroq va barqarorroq.

import { Injectable } from '@nestjs/common';

export type RegistrationStep = 'waiting_phone' | 'waiting_location';

interface RegistrationState {
  step: RegistrationStep;
  phone?: string;
}

@Injectable()
export class RegistrationStateService {
  private readonly states = new Map<number, RegistrationState>();

  startPhoneStep(userId: number): void {
    this.states.set(userId, { step: 'waiting_phone' });
  }

  setPhoneAndAwaitLocation(userId: number, phone: string): void {
    this.states.set(userId, { step: 'waiting_location', phone });
  }

  get(userId: number): RegistrationState | undefined {
    return this.states.get(userId);
  }

  clear(userId: number): void {
    this.states.delete(userId);
  }

  isRegistering(userId: number): boolean {
    return this.states.has(userId);
  }
}
