'use client'

import { useEffect, useRef, useState } from 'react'
import { gql } from '@apollo/client'
import { useQuery, useLazyQuery } from '@apollo/client/react'

const GET_COMMUTER_TOWNS = gql`
  query GetCommuterTowns {
    commuterTowns {
      id
      name
    }
  }
`

const SEARCH_JOBS = gql`
  query SearchJobs(
    $city: City
    $sponsorOnly: Boolean
    $minSalary: Int
    $maxTravelMinutes: Int
    $originTownId: ID
    $page: Int
    $pageSize: Int
    $sortOrder: SortOrder
  ) {
    jobs(
      city: $city
      sponsorOnly: $sponsorOnly
      minSalary: $minSalary
      maxTravelMinutes: $maxTravelMinutes
      originTownId: $originTownId
      page: $page
      pageSize: $pageSize
      sortOrder: $sortOrder
    ) {
      total
      page
      pageSize
      jobs {
        job {
          id
          title
          salaryMin
          salaryMax
          techStack
          isHybrid
          officeDaysPerWeek
          jobUrl
          postedAt
        }
        company {
          id
          name
          isLicensedSponsor
          licenseType
        }
        commute {
          id
          durationMinutes
          anytimeReturnCost
          flexiSeasonCost
          monthlyPassCost
        }
        monthlyCommuteCost
      }
    }
  }
`

const CITIES = ['LONDON', 'BIRMINGHAM'] as const
const MAX_TRAVEL_OPTIONS = [30, 45, 60, 90, 120]

interface CommuterTown { id: string; name: string; closestStation: string }
interface JobResultData { jobs: { jobs: unknown[]; total: number; page: number; pageSize: number } }

interface Props {
  onResults: (data: { jobs: unknown[]; total: number; page: number; pageSize: number } | null, loading: boolean) => void
  onPageChange?: (goToPage: (page: number) => void) => void
}

export function SearchPanel({ onResults, onPageChange }: Readonly<Props>) {
  const { data: townsData } = useQuery<{ commuterTowns: CommuterTown[] }>(GET_COMMUTER_TOWNS)
  const [searchJobs, { data: jobsData, loading: jobsLoading, error: jobsError }] =
    useLazyQuery<JobResultData>(SEARCH_JOBS)

  const [page, setPage] = useState(1)
  // Store current filter vars so page changes can re-run with the same filters
  const currentVarsRef = useRef<Record<string, unknown>>({ sponsorOnly: true, minSalary: 41700, sortOrder: 'DESC' })



  const runSearch = (vars: Record<string, unknown>, targetPage: number) => {
    currentVarsRef.current = vars
    setPage(targetPage)
    onResults(null, true)
    searchJobs({ variables: { ...vars, page: targetPage } })
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)

    const originTownId = fd.get('originTownId') as string | null
    const city = fd.get('city') as string | null
    const maxTravelMinutes = fd.get('maxTravelMinutes') as string | null
    const minSalary = fd.get('minSalary') as string | null
    const sortOrder = fd.get('sortOrder') as string | null
    const sponsorOnly = (form.querySelector('#sponsorOnly') as HTMLInputElement)?.checked ?? false

    runSearch({
      originTownId: originTownId || undefined,
      city: city || undefined,
      maxTravelMinutes: maxTravelMinutes ? Number.parseInt(maxTravelMinutes, 10) : undefined,
      minSalary: minSalary ? Number.parseInt(minSalary, 10) : undefined,
      sponsorOnly,
      sortOrder: sortOrder === 'ASC' ? 'ASC' : 'DESC',
    }, 1) // always reset to page 1 on new search
  }

  // Propagate query state changes to parent via effect (Apollo v4 removed onCompleted/onError from useLazyQuery)
  useEffect(() => {
    if (jobsLoading) return
    if (jobsData?.jobs) {
      const page = jobsData.jobs
      onResults({ jobs: page.jobs, total: page.total, page: page.page, pageSize: page.pageSize }, false)
    } else if (jobsError) {
      onResults(null, false)
    }
  }, [jobsData, jobsLoading, jobsError]) // eslint-disable-line react-hooks/exhaustive-deps


  // Auto-search on mount with default filters
  useEffect(() => {
    onResults(null, true)
    searchJobs({ variables: { ...currentVarsRef.current, page: 1 } })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Expose goToPage to parent so JobGrid pagination controls can trigger page changes
  useEffect(() => {
    onPageChange?.((targetPage: number) => runSearch(currentVarsRef.current, targetPage))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps


  const towns: CommuterTown[] = townsData?.commuterTowns ?? []

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl shadow"
    >
      <div className="hidden flex-col gap-1">
        <label htmlFor="originTown" className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Origin Town
        </label>
        <select
          id="originTown"
          name="originTownId"
          className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-sm"
        >
          <option value="">Any</option>
          {towns.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="city" className="text-sm font-medium text-slate-700 dark:text-slate-300">
          City
        </label>
        <select
          id="city"
          name="city"
          className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-sm"
        >
          <option value="">Any</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c.charAt(0) + c.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="sortOrder" className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Sort by Date
        </label>
        <select
          id="sortOrder"
          name="sortOrder"
          defaultValue="DESC"
          className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-sm"
        >
          <option value="DESC">Newest first</option>
          <option value="ASC">Oldest first</option>
        </select>
      </div>

      <div className="hidden flex-col gap-1">
        <label htmlFor="maxTravel" className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Max Travel (min)
        </label>
        <select
          id="maxTravel"
          name="maxTravelMinutes"
          className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-sm"
        >
          <option value="">Any</option>
          {MAX_TRAVEL_OPTIONS.map((m) => (
            <option key={m} value={m}>
              {m} min
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="minSalary" className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Min Salary (£)
        </label>
        <input
          id="minSalary"
          name="minSalary"
          type="number"
          defaultValue={41700}
          className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-sm w-32"
        />
      </div>

      <div className="flex items-end gap-2">
        <label htmlFor="sponsorOnly" className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Visa Sponsorship Only
        </label>
        <input
          id="sponsorOnly"
          name="sponsorOnly"
          type="checkbox"
          defaultChecked
          className="h-4 w-4 rounded border-slate-300"
        />
      </div>

      <div className="flex items-end">
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
        >
          Search
        </button>
      </div>
    </form>
  )
}
