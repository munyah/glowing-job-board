'use client'

import { useRef, useState } from 'react'
import { ThemeToggle } from '@/components/ThemeToggle'
import { SearchPanel } from '@/components/SearchPanel'
import { JobGrid } from '@/components/JobGrid'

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

export default function Home() {
  const [results, setResults] = useState<JobResult[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [pagination, setPagination] = useState<PaginationInfo | null>(null)
  const goToPageRef = useRef<((page: number) => void) | null>(null)

  const handleResults = (
    data: { jobs: unknown[]; total: number; page: number; pageSize: number } | null,
    isLoading: boolean,
  ) => {
    setLoading(isLoading)
    if (data) {
      setResults(data.jobs as JobResult[])
      setPagination({ total: data.total, page: data.page, pageSize: data.pageSize })
      setSearched(true)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400">
            UK Tech Route
          </h1>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 flex flex-col gap-6">
        <SearchPanel
          onResults={handleResults}
          onPageChange={(fn) => { goToPageRef.current = fn }}
        />
        <JobGrid
          results={results}
          loading={loading}
          searched={searched}
          pagination={pagination}
          onPageChange={(p) => goToPageRef.current?.(p)}
        />
      </main>
    </div>
  )
}
