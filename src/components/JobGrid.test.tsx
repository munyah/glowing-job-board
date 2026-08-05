import { render, screen } from '@testing-library/react'
import { JobGrid } from './JobGrid'

const makeJob = (id: string) => ({
  job: {
    id,
    title: `Job ${id}`,
    salaryMin: 50000,
    salaryMax: 70000,
    techStack: ['TypeScript'],
    isHybrid: false,
    officeDaysPerWeek: 5,
    jobUrl: `https://example.com/job/${id}`,
    postedAt: '2026-08-01',
  },
  company: {
    id: `c${id}`,
    name: `Company ${id}`,
    isLicensedSponsor: false,
    licenseType: null,
  },
  commute: null,
  monthlyCommuteCost: null,
})

describe('JobGrid', () => {
  it('shows 6 skeleton cards when loading', () => {
    render(<JobGrid results={null} loading={true} searched={false} />)
    expect(screen.getAllByTestId('skeleton-card')).toHaveLength(6)
  })

  it('renders job cards when results are provided', () => {
    const results = { jobs: [makeJob('1'), makeJob('2'), makeJob('3')] }
    render(<JobGrid results={results} loading={false} searched={true} />)
    expect(screen.getByText('Job 1')).toBeInTheDocument()
    expect(screen.getByText('Job 2')).toBeInTheDocument()
    expect(screen.getByText('Job 3')).toBeInTheDocument()
  })

  it('shows "No jobs found" when searched and no results', () => {
    const results = { jobs: [] }
    render(<JobGrid results={results} loading={false} searched={true} />)
    expect(screen.getByText(/no jobs found/i)).toBeInTheDocument()
  })

  it('shows result count when jobs are present', () => {
    const results = { jobs: [makeJob('1'), makeJob('2')] }
    render(<JobGrid results={results} loading={false} searched={true} />)
    expect(screen.getByText(/2 jobs? found/i)).toBeInTheDocument()
  })
})
