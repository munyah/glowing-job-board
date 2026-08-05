export interface NormalizedJob {
  title: string
  companyName: string
  salaryMin: number | null
  salaryMax: number | null
  jobUrl: string
  techStack: string[]
  isHybrid: boolean
  officeDaysPerWeek: number
}

export interface JobBoardProvider {
  fetchJobs(city: string): Promise<NormalizedJob[]>
}

export const TECH_KEYWORDS = [
  'React', 'TypeScript', 'Node.js', 'Python', 'AWS', 'Docker', 'Kubernetes',
  'Go', 'Java', 'PostgreSQL', 'GraphQL', 'Next.js', 'Vue', 'Angular',
  'Redis', 'Terraform',
]

export function extractTechStack(text: string): string[] {
  return TECH_KEYWORDS.filter(kw =>
    new RegExp(`\\b${kw.replace('.', '\\.')}\\b`, 'i').test(text)
  )
}
