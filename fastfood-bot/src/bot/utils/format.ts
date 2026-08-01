// src/bot/utils/format.ts

export function formatMoney(amount: number): string {
  return `${amount.toLocaleString('ru-RU')} so'm`;
}
