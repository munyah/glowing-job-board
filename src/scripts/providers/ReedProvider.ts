import { extractTechStack, JobBoardProvider, NormalizedJob } from './types'

interface ReedJob {
  jobTitle: string
  employerName: string
  locationName: string
  minimumSalary?: number | null
  maximumSalary?: number | null
  jobUrl: string
  jobDescription: string
}

interface ReedResponse {
  results: ReedJob[]
}

export class ReedProvider implements JobBoardProvider {
  private apiKey: string

  constructor() {
    this.apiKey = process.env.REED_API_KEY ?? ''
  }

  async fetchJobs(): Promise<NormalizedJob[]> {
    const url =
      `https://www.reed.co.uk/api/1.0/search` +
      `?keywords=software+engineer+developer&resultsToTake=100`

    const authHeader = 'Basic ' + Buffer.from(this.apiKey + ':').toString('base64')

    const response = await fetch(url, {
      headers: {
        Authorization: authHeader,
      },
    })

    if (!response.ok) {
      console.warn(`[Reed] search returned ${response.status} — skipping`)
      return []
    }

    const data: ReedResponse = await response.json()
    const results = data.results ?? []

    return results.map(job => ({
      title: job.jobTitle,
      companyName: job.employerName,
      companyLocation: job.locationName ?? '',
      salaryMin: job.minimumSalary ?? null,
      salaryMax: job.maximumSalary ?? null,
      jobUrl: job.jobUrl,
      techStack: extractTechStack(job.jobDescription),
      isHybrid: false,
      officeDaysPerWeek: 0,
    }))
  }
}
