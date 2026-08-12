import { extractTechStack, JobBoardProvider, NormalizedJob } from './types'

interface AdzunaResult {
  title: string
  company: { display_name: string }
  location: { display_name: string }
  salary_min?: number | null
  salary_max?: number | null
  redirect_url: string
  description: string
  created: string // ISO 8601 date string
}

interface AdzunaResponse {
  results: AdzunaResult[]
}

export class AdzunaProvider implements JobBoardProvider {
  private readonly appId: string
  private readonly apiKey: string

  constructor() {
    this.appId = process.env.ADZUNA_APP_ID ?? ''
    this.apiKey = process.env.ADZUNA_API_KEY ?? ''
  }

  async fetchJobs(city: string): Promise<NormalizedJob[]> {
    const jobs: NormalizedJob[] = []
    const oneMonthAgo = new Date()
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1)

    for (let page = 1; page <= 10; page++) {
      const url =
        `https://api.adzuna.com/v1/api/jobs/gb/search/${page}` +
        `?app_id=${this.appId}&app_key=${this.apiKey}` +
        `&where=${encodeURIComponent(city)}&category=it-jobs&results_per_page=50&max_days_old=31`

      const response = await fetch(url, {
        headers: {
          'content-type': 'application/json',
        },
      })
      if (!response.ok) {
        console.warn(`[Adzuna] page ${page} returned ${response.status} — stopping pagination`)
        break
      }

      const data: AdzunaResponse = await response.json()
      if (!data.results || data.results.length === 0) break

      for (const result of data.results) {
        if (result.created && new Date(result.created) < oneMonthAgo) continue

        // console.log(' check ', result.redirect_url)
        jobs.push({
          title: result.title,
          companyName: result.company.display_name,
          companyLocation: result.location.display_name,
          salaryMin: result.salary_min ?? null,
          salaryMax: result.salary_max ?? null,
          jobUrl: result.redirect_url,
          techStack: extractTechStack(result.description),
          isHybrid: false,
          officeDaysPerWeek: 0,
        })
      }
    }

    return jobs
  }
}
