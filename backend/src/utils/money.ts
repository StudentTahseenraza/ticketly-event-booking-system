/** Rounds to 2 decimals so floating-point noise (0.1 * 3) never reaches stored prices. */
export const roundMoney = (amount: number): number => Math.round(amount * 100) / 100;
