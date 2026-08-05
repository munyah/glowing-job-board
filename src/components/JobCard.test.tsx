import { render, screen } from '@testing-library/react'
import { JobCard } from './JobCard'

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
})
