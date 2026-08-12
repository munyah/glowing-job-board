import { render, screen } from '@testing-library/react'
import { JobCard, formatRelativeDate } from './JobCard'

const baseJob = {
  id: '1',
  title: 'Senior Engineer',
  salaryMin: 60000,
  salaryMax: 85000,
  techStack: ['TypeScript', 'React', 'GraphQL'],
  isHybrid: true,
  officeDaysPerWeek: 2,
  jobUrl: 'https://example.com/job/1',
  postedAt: '2026-08-01',
}

const baseCompany = {
  id: '10',
  name: 'Acme Ltd',
  isLicensedSponsor: false,
  licenseType: null,
}

const baseCommute = {
  id: '100',
  durationMinutes: 45,
  anytimeReturnCost: 5000,
  flexiSeasonCost: 4200,
  monthlyPassCost: 3800,
}

describe('formatRelativeDate', () => {
  const now = new Date('2026-08-11T12:00:00Z')

  it('returns "Posted today" for the same calendar day', () => {
    expect(formatRelativeDate('2026-08-11T09:00:00Z', now)).toBe('Posted today')
  })

  it('returns "Posted yesterday" for 1 day ago', () => {
    expect(formatRelativeDate('2026-08-10T09:00:00Z', now)).toBe('Posted yesterday')
  })

  it('returns "Posted N days ago" for 2-29 days ago', () => {
    expect(formatRelativeDate('2026-08-01T09:00:00Z', now)).toBe('Posted 10 days ago')
  })

  it('returns an absolute date for 30+ days ago', () => {
    expect(formatRelativeDate('2026-06-01T09:00:00Z', now)).toBe('Posted on 1 Jun 2026')
  })

  it('returns "Posted date unknown" for an unparseable date', () => {
    expect(formatRelativeDate('not-a-date', now)).toBe('Posted date unknown')
  })
})

describe('JobCard', () => {
  it('renders title and company name', () => {
    render(
      <JobCard
        job={baseJob}
        company={baseCompany}
        commute={null}
        monthlyCommuteCost={null}
      />,
    )
    expect(screen.getByText('Senior Engineer')).toBeInTheDocument()
    expect(screen.getByText('Acme Ltd')).toBeInTheDocument()
  })

  it('renders salary range formatted correctly', () => {
    render(
      <JobCard
        job={baseJob}
        company={baseCompany}
        commute={null}
        monthlyCommuteCost={null}
      />,
    )
    expect(screen.getByText('£60,000 – £85,000')).toBeInTheDocument()
  })

  it('renders tech stack chips', () => {
    render(
      <JobCard
        job={baseJob}
        company={baseCompany}
        commute={null}
        monthlyCommuteCost={null}
      />,
    )
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('GraphQL')).toBeInTheDocument()
  })

  it('hides sponsorship badge when not a licensed sponsor', () => {
    render(
      <JobCard
        job={baseJob}
        company={baseCompany}
        commute={null}
        monthlyCommuteCost={null}
      />,
    )
    expect(screen.queryByText(/sponsorship confirmed/i)).not.toBeInTheDocument()
  })

  it('shows sponsorship badge when company is a licensed sponsor', () => {
    render(
      <JobCard
        job={baseJob}
        company={{ ...baseCompany, isLicensedSponsor: true }}
        commute={null}
        monthlyCommuteCost={null}
      />,
    )
    expect(screen.getByText(/sponsorship confirmed/i)).toBeInTheDocument()
  })

  it('shows commute block with formatted monthly cost', () => {
    render(
      <JobCard
        job={baseJob}
        company={baseCompany}
        commute={baseCommute}
        monthlyCommuteCost={416}
      />,
    )
    expect(screen.getByText('£416.00 / mo')).toBeInTheDocument()
  })

  it('hides commute block when commute is null', () => {
    render(
      <JobCard
        job={baseJob}
        company={baseCompany}
        commute={null}
        monthlyCommuteCost={null}
      />,
    )
    expect(screen.queryByText(/\/ mo/i)).not.toBeInTheDocument()
  })

  it('shows the posted date', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-08-11T12:00:00Z'))
    try {
      render(
        <JobCard
          job={{ ...baseJob, postedAt: '2026-08-01T09:00:00Z' }}
          company={baseCompany}
          commute={null}
          monthlyCommuteCost={null}
        />,
      )
      expect(screen.getByText('Posted 10 days ago')).toBeInTheDocument()
    } finally {
      jest.useRealTimers()
    }
  })
})
