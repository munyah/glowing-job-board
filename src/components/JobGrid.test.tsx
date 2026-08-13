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
    render(<JobGrid results={[]} loading={true} searched={false} />)
    expect(screen.getAllByTestId('skeleton-card')).toHaveLength(6)
  })

  it('renders job cards when results are provided', () => {
    render(<JobGrid results={[makeJob('1'), makeJob('2'), makeJob('3')]} loading={false} searched={true} />)
    expect(screen.getByText('Job 1')).toBeInTheDocument()
    expect(screen.getByText('Job 2')).toBeInTheDocument()
    expect(screen.getByText('Job 3')).toBeInTheDocument()
  })

  it('shows "No jobs found" when searched and no results', () => {
    render(<JobGrid results={[]} loading={false} searched={true} />)
    expect(screen.getByText(/no jobs found/i)).toBeInTheDocument()
  })

  it('shows total count from pagination when provided', () => {
    const pagination = { total: 47, page: 1, pageSize: 20 }
    render(<JobGrid results={[makeJob('1'), makeJob('2')]} loading={false} searched={true} pagination={pagination} />)
    expect(screen.getByText(/47 jobs found/i)).toBeInTheDocument()
  })

  it('shows Previous/Next buttons when more than one page', () => {
    const pagination = { total: 50, page: 1, pageSize: 20 }
    render(<JobGrid results={[makeJob('1')]} loading={false} searched={true} pagination={pagination} />)
    expect(screen.getByRole('button', { name: /^next$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /previous/i })).toBeInTheDocument()
  })

  it('disables Previous on first page and Next on last page', () => {
    const firstPage = { total: 40, page: 1, pageSize: 20 }
    const { rerender } = render(<JobGrid results={[makeJob('1')]} loading={false} searched={true} pagination={firstPage} />)
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /^next$/i })).not.toBeDisabled()

    const lastPage = { total: 40, page: 2, pageSize: 20 }
    rerender(<JobGrid results={[makeJob('1')]} loading={false} searched={true} pagination={lastPage} />)
    expect(screen.getByRole('button', { name: /^next$/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /previous/i })).not.toBeDisabled()
  })
})
