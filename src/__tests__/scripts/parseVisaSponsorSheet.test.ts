/** @jest-environment node */
import { parseVisaSponsorSheet } from '@/scripts/parseVisaSponsorSheet'
import { createSponsorFixture } from '../fixtures/createSponsorFixture'

const mockFetch = jest.spyOn(global, 'fetch')

describe('parseVisaSponsorSheet', () => {
  beforeEach(() => {
    const fixture = createSponsorFixture()
    mockFetch.mockResolvedValue({
      ok: true,
      arrayBuffer: async () => fixture,
    } as unknown as Response)
  })

  afterEach(() => mockFetch.mockReset())

  it('returns a Set of normalized company names', async () => {
    const result = await parseVisaSponsorSheet('https://example.com/sheet.xlsx')
    expect(result).toBeInstanceOf(Set)
    expect(result.has('acme')).toBe(true)
    expect(result.has('techcorp')).toBe(true)
  })

  it('includes all rows regardless of Route column', async () => {
    const result = await parseVisaSponsorSheet('https://example.com/sheet.xlsx')
    // All organisations in the file are included — filtering by route is not required
    // (the gov.uk Worker register file only contains Worker-route sponsors)
    expect(result.size).toBe(3)
  })

  it('throws on non-ok response', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 404 } as unknown as Response)
    await expect(parseVisaSponsorSheet('https://example.com/sheet.xlsx')).rejects.toThrow('404')
  })
})
