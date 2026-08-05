/** @jest-environment node */
import { AdzunaProvider } from '@/scripts/providers/AdzunaProvider'

const mockFetch = jest.spyOn(global, 'fetch')

function makeAdzunaResponse(results: object[], ok = true) {
  return {
    ok,
    json: async () => ({ results }),
  } as unknown as Response
}

function makeJob(overrides: object = {}) {
  return {
    title: 'Software Engineer',
    company: { display_name: 'Acme Ltd' },
    location: { display_name: 'London' },
    salary_min: 50000,
    salary_max: 80000,
    redirect_url: 'https://adzuna.com/job/123',
    description: 'We use React and TypeScript in our stack',
    created: new Date().toISOString(),
    ...overrides,
  }
}

describe('AdzunaProvider', () => {
  beforeEach(() => {
    process.env.ADZUNA_APP_ID = 'test-app-id'
    process.env.ADZUNA_API_KEY = 'test-api-key'
  })

  afterEach(() => mockFetch.mockReset())

  it('constructs the correct fetch URL with city and credentials', async () => {
    mockFetch.mockResolvedValue(makeAdzunaResponse([makeJob()]))

    const provider = new AdzunaProvider()
    await provider.fetchJobs('London')

    const calledUrl = (mockFetch.mock.calls[0][0] as string)
    expect(calledUrl).toContain('api.adzuna.com/v1/api/jobs/gb/search/1')
    expect(calledUrl).toContain('app_id=test-app-id')
    expect(calledUrl).toContain('app_key=test-api-key')
    expect(calledUrl).toContain('where=London')
    expect(calledUrl).toContain('category=it-jobs')
    expect(calledUrl).toContain('max_days_old=31')
    expect(calledUrl).toContain('sort_by=date')
    expect(calledUrl).toContain('sort_dir=down')
  })

  it('normalises job fields correctly', async () => {
    mockFetch.mockResolvedValue(makeAdzunaResponse([makeJob()]))

    const provider = new AdzunaProvider()
    const jobs = await provider.fetchJobs('London')

    expect(jobs[0]).toMatchObject({
      title: 'Software Engineer',
      companyName: 'Acme Ltd',
      salaryMin: 50000,
      salaryMax: 80000,
      jobUrl: 'https://adzuna.com/job/123',
    })
  })

  it('extracts tech stack from description', async () => {
    mockFetch.mockResolvedValue(makeAdzunaResponse([makeJob()]))

    const provider = new AdzunaProvider()
    const jobs = await provider.fetchJobs('London')

    expect(jobs[0].techStack).toContain('React')
    expect(jobs[0].techStack).toContain('TypeScript')
  })

  it('handles null salary values', async () => {
    const jobWithNoSalary = makeJob({ salary_min: undefined, salary_max: undefined })
    mockFetch.mockResolvedValue(makeAdzunaResponse([jobWithNoSalary]))

    const provider = new AdzunaProvider()
    const jobs = await provider.fetchJobs('London')

    expect(jobs[0].salaryMin).toBeNull()
    expect(jobs[0].salaryMax).toBeNull()
  })

  it('excludes jobs older than one month', async () => {
    const oldDate = new Date()
    oldDate.setMonth(oldDate.getMonth() - 2)
    const recentDate = new Date()

    mockFetch
      .mockResolvedValueOnce(makeAdzunaResponse([
        makeJob({ created: oldDate.toISOString() }),
        makeJob({ created: recentDate.toISOString(), redirect_url: 'https://adzuna.com/job/recent' }),
      ]))
      .mockResolvedValue(makeAdzunaResponse([]))

    const provider = new AdzunaProvider()
    const jobs = await provider.fetchJobs('London')

    expect(jobs).toHaveLength(1)
    expect(jobs[0].jobUrl).toBe('https://adzuna.com/job/recent')
  })

  it('paginates through up to 5 pages', async () => {
    // Return one job per page for all 5 pages, then empty to stop
    mockFetch
      .mockResolvedValueOnce(makeAdzunaResponse([makeJob()]))
      .mockResolvedValueOnce(makeAdzunaResponse([makeJob()]))
      .mockResolvedValueOnce(makeAdzunaResponse([makeJob()]))
      .mockResolvedValueOnce(makeAdzunaResponse([makeJob()]))
      .mockResolvedValueOnce(makeAdzunaResponse([makeJob()]))

    const provider = new AdzunaProvider()
    const jobs = await provider.fetchJobs('London')

    expect(mockFetch).toHaveBeenCalledTimes(5)
    expect(jobs).toHaveLength(5)
  })
})
