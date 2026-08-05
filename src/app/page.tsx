'use client'

import { useState } from 'react'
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

export default function Home() {
  const [results, setResults] = useState<{ jobs: JobResult[] } | null>(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const handleResults = (data: { jobs: unknown[] } | null, isLoading: boolean) => {
    setLoading(isLoading)
    if (data) {
      setResults(data as { jobs: JobResult[] })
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
        <SearchPanel onResults={handleResults} />
        <JobGrid results={results} loading={loading} searched={searched} />
      </main>
    </div>
  )
}
