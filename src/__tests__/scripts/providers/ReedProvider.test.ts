/** @jest-environment node */
import { ReedProvider } from '@/scripts/providers/ReedProvider'

const mockFetch = jest.spyOn(global, 'fetch')

function makeReedResponse(results: object[], ok = true) {
  return {
    ok,
    json: async () => ({ results }),
  } as unknown as Response
}

function makeJob(overrides: object = {}) {
  return {
    jobTitle: 'Senior Developer',
    employerName: 'Tech Co',
    locationName: 'London',
    minimumSalary: 60000,
    maximumSalary: 90000,
    jobUrl: 'https://www.reed.co.uk/jobs/123',
    jobDescription: 'We use React, TypeScript and Node.js',
    ...overrides,
  }
}

describe('ReedProvider', () => {
  beforeEach(() => {
    process.env.REED_API_KEY = 'test-reed-key'
  })

  afterEach(() => mockFetch.mockReset())

  it('sets Basic Auth header with API key', async () => {
    mockFetch.mockResolvedValue(makeReedResponse([makeJob()]))

    const provider = new ReedProvider()
    await provider.fetchJobs()

    const callArgs = mockFetch.mock.calls[0]
    const options = callArgs[1] as RequestInit
    const expectedAuth = 'Basic ' + Buffer.from('test-reed-key:').toString('base64')
    expect((options.headers as Record<string, string>).Authorization).toBe(expectedAuth)
  })

  it('searches UK-wide with no locationName restriction', async () => {
    mockFetch.mockResolvedValue(makeReedResponse([makeJob()]))

    const provider = new ReedProvider()
    await provider.fetchJobs()

    const calledUrl = (mockFetch.mock.calls[0][0] as string)
    expect(calledUrl).toContain('reed.co.uk/api/1.0/search')
    expect(calledUrl).not.toContain('locationName=')
  })

  it('normalises job fields to the expected shape', async () => {
    mockFetch.mockResolvedValue(makeReedResponse([makeJob()]))

    const provider = new ReedProvider()
    const jobs = await provider.fetchJobs()

    expect(jobs[0]).toMatchObject({
      title: 'Senior Developer',
      companyName: 'Tech Co',
      companyLocation: 'London',
      salaryMin: 60000,
      salaryMax: 90000,
      jobUrl: 'https://www.reed.co.uk/jobs/123',
    })
  })

  it('extracts tech stack from job description', async () => {
    mockFetch.mockResolvedValue(makeReedResponse([makeJob()]))

    const provider = new ReedProvider()
    const jobs = await provider.fetchJobs()

    expect(jobs[0].techStack).toContain('React')
    expect(jobs[0].techStack).toContain('TypeScript')
    expect(jobs[0].techStack).toContain('Node.js')
  })
})
