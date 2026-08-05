import { normalizeCompanyName } from '@/lib/normalizeCompanyName'

describe('normalizeCompanyName', () => {
  it('lowercases the name', () => {
    expect(normalizeCompanyName('Accenture')).toBe('accenture')
  })

  it('strips "Limited" suffix', () => {
    expect(normalizeCompanyName('TechCorp Limited')).toBe('techcorp')
  })

  it('strips "Ltd" suffix', () => {
    expect(normalizeCompanyName('TechCorp Ltd')).toBe('techcorp')
  })

  it('strips "PLC" suffix', () => {
    expect(normalizeCompanyName('BankCo PLC')).toBe('bankco')
  })

  it('strips "Inc" suffix', () => {
    expect(normalizeCompanyName('Startup Inc')).toBe('startup')
  })

  it('strips trailing dot after suffix', () => {
    expect(normalizeCompanyName('TechCorp Ltd.')).toBe('techcorp')
  })

  it('collapses extra whitespace', () => {
    expect(normalizeCompanyName('  Big  Corp  Ltd  ')).toBe('big corp')
  })

  it('strips special characters', () => {
    expect(normalizeCompanyName('Tech & Co.')).toBe('tech co')
  })
})
