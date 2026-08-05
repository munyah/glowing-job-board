export interface NormalizedJob {
  title: string
  companyName: string
  companyLocation: string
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
  'Redis', 'Terraform', 'GCP', 'Azure', 'Kafka', 'Elasticsearch', 'RabbitMQ',
  'MongoDB', 'MySQL', 'Postgres', 'Oracle', 'SQL', 'NoSQL', 'Redis',
  'GraphQL', 'React.js', 'Wordpress', 'Laravel', 'Symfony', 'Ruby on Rails', 'Java', 'Swift', 'Objective-C',
  'Flutter', 'React Native', 'Kotlin', 'QA', 'Selenium', 'Appium', 'Playwright',
  'Cypress', 'Jest', 'Mocha', 'Jasmine', 'Protractor', 'Cucumber', 'TestNG',
  'Maven', 'Gradle', 'NPM', 'Yarn', 'Composer', 'Pip', 'Grunt', 'Gulp',
]

export function extractTechStack(text: string): string[] {
  return TECH_KEYWORDS.filter(kw => {
    const escaped = kw.replace('.', String.raw`\.`)
    return new RegExp(String.raw`\b${escaped}\b`, 'i').test(text)
  })
}
