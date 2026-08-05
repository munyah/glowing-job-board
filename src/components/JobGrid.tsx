'use client'

import { JobCard } from './JobCard'

interface JobResult {
  job: {
    id: string
    title: string
    salaryMin: number | null
    salaryMax: number | null
    techStack: string[]
    isHybrid: boolean
    officeDaysPerWeek: number
    jobUrl: string
    postedAt: string
  }
  company: {
    id: string
    name: string
    isLicensedSponsor: boolean
    licenseType: string | null
  }
  commute: {
    id: string
    durationMinutes: number
    anytimeReturnCost: number
    flexiSeasonCost: number | null
    monthlyPassCost: number | null
  } | null
  monthlyCommuteCost: number | null
}

interface Props {
  results: { jobs: JobResult[] } | null
  loading: boolean
  searched: boolean
}

function SkeletonCard() {
  return (
    <div
      data-testid="skeleton-card"
      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-sm animate-pulse flex flex-col gap-3"
    >
      <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="flex gap-2">
        <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-700" />
      </div>
    </div>
  )
}

export function JobGrid({ results, loading, searched }: Props) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  if (searched && results && results.jobs.length === 0) {
    return (
      <div className="py-16 text-center text-slate-500 dark:text-slate-400">
        No jobs found matching your criteria.
      </div>
    )
  }

  if (!results || results.jobs.length === 0) {
    return null
  }

  const { jobs } = results

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'} found
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {jobs.map((result) => (
          <JobCard
            key={result.job.id}
            job={result.job}
            company={result.company}
            commute={result.commute}
            monthlyCommuteCost={result.monthlyCommuteCost}
          />
        ))}
      </div>
    </div>
  )
}
