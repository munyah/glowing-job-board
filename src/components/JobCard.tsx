'use client'

import { ArrowUpRight, ShieldCheck } from 'lucide-react'

interface Job {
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

interface Company {
  id: string
  name: string
  isLicensedSponsor: boolean
  licenseType: string | null
}

interface CommuteRoute {
  id: string
  durationMinutes: number
  anytimeReturnCost: number
  flexiSeasonCost: number | null
  monthlyPassCost: number | null
}

interface Props {
  job: Job
  company: Company
  commute: CommuteRoute | null
  monthlyCommuteCost: number | null
}

function formatSalary(min: number | null, max: number | null): string | null {
  if (min == null && max == null) return null
  const fmt = (n: number) =>
    '£' + n.toLocaleString('en-GB')
  if (min != null && max != null) return `${fmt(min)} – ${fmt(max)}`
  if (min != null) return `from ${fmt(min)}`
  return `up to ${fmt(max!)}`
}

export function formatRelativeDate(postedAt: string, now: Date = new Date()): string {
  const posted = new Date(postedAt)
  if (Number.isNaN(posted.getTime())) return 'Posted date unknown'

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dayDiff = Math.round(
    (startOfDay(now).getTime() - startOfDay(posted).getTime()) / (1000 * 60 * 60 * 24),
  )

  if (dayDiff <= 0) return 'Posted today'
  if (dayDiff === 1) return 'Posted yesterday'
  if (dayDiff < 30) return `Posted ${dayDiff} days ago`

  const formatted = posted.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return `Posted on ${formatted}`
}

export function JobCard({ job, company, commute, monthlyCommuteCost }: Props) {
  const salary = formatSalary(job.salaryMin, job.salaryMax)

  return (
    <article className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col gap-3 transition-[box-shadow,border-color] hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {job.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{company.name}</p>
          <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">{formatRelativeDate(job.postedAt)}</p>
        </div>
        {company.isLicensedSponsor && (
          <span
            title="This company holds a valid UK Skilled Worker visa sponsor licence"
            className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-200 whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Sponsorship Confirmed
          </span>
        )}
      </div>

      {/* Salary */}
      {salary && (
        <p className="text-base font-semibold text-blue-700 dark:text-blue-400">{salary}</p>
      )}

      {/* Tech stack chips */}
      {job.techStack.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {job.techStack.map((tech) => (
            <span
              key={tech}
              className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs text-slate-700 dark:text-slate-300"
            >
              {tech}
            </span>
          ))}
        </div>
      )}

      {/* Commute block */}
      {commute && monthlyCommuteCost != null && (
        <div className="rounded-md bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-sm text-slate-700 dark:text-slate-300 flex items-center justify-between">
          <span>{commute.durationMinutes} min commute</span>
          <span className="font-semibold text-blue-700 dark:text-blue-400">
            £{monthlyCommuteCost.toFixed(2)} / mo
          </span>
        </div>
      )}

      {job.jobUrl && (
        <a
          href={job.jobUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
        >
          View Job
          <ArrowUpRight className="h-4 w-4" />
        </a>
      )}

    </article>
  )
}
