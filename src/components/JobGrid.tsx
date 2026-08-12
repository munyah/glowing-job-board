'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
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

interface PaginationInfo { total: number; page: number; pageSize: number }

interface Props {
  results: JobResult[]
  loading: boolean
  searched: boolean
  pagination?: PaginationInfo | null
  onPageChange?: (page: number) => void
}

function SkeletonCard() {
  return (
    <div
      data-testid="skeleton-card"
      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse flex flex-col gap-3"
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

function Pagination({ pagination, onPageChange }: Readonly<{ pagination: PaginationInfo; onPageChange?: (pge: number) => void }>) {
  const { total, page, pageSize } = pagination
  const totalPages = Math.ceil(total / pageSize)
  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-center gap-2 pt-4">
      <button
        onClick={() => onPageChange?.(page - 1)}
        disabled={page <= 1}
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
        Previous
      </button>
      <span className="text-sm text-slate-500 dark:text-slate-400">
        Page {page} of {totalPages}
      </span>
      <button
        onClick={() => onPageChange?.(page + 1)}
        disabled={page >= totalPages}
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

export function JobGrid({ results, loading, searched, pagination, onPageChange }: Readonly<Props>) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  if (searched && results.length === 0) {
    return (
      <div className="py-16 text-center text-slate-500 dark:text-slate-400">
        No jobs found matching your criteria.
      </div>
    )
  }

  if (results.length === 0) return null

  const total = pagination?.total ?? results.length

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {total} {total === 1 ? 'job' : 'jobs'} found
      </p>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((result) => (
          <JobCard
            key={result.job.id}
            job={result.job}
            company={result.company}
            commute={result.commute}
            monthlyCommuteCost={result.monthlyCommuteCost}
          />
        ))}
      </div>
      {pagination && <Pagination pagination={pagination} onPageChange={onPageChange} />}
    </div>
  )
}
