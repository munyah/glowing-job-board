export function calculateMonthlyCommuteCost(
  anytimeReturnCost: number,
  officeDaysPerWeek: number,
): number {
  return anytimeReturnCost * officeDaysPerWeek * 4
}
