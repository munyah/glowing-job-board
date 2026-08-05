import { calculateMonthlyCommuteCost } from '@/lib/monthlyCommuteCost'

describe('calculateMonthlyCommuteCost', () => {
  it('multiplies anytime return by days per week by 4 weeks', () => {
    expect(calculateMonthlyCommuteCost(52.0, 2)).toBeCloseTo(416.0)
  })

  it('handles 1 day per week', () => {
    expect(calculateMonthlyCommuteCost(28.80, 1)).toBeCloseTo(115.2)
  })

  it('handles 5 days per week', () => {
    expect(calculateMonthlyCommuteCost(12.40, 5)).toBeCloseTo(248.0)
  })

  it('returns 0 when cost is 0', () => {
    expect(calculateMonthlyCommuteCost(0, 3)).toBe(0)
  })
})
