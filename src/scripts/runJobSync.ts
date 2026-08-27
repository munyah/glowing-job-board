import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, City } from '@prisma/client'
import { parseVisaSponsorSheet } from './parseVisaSponsorSheet'
import { AdzunaProvider } from './providers/AdzunaProvider'
import { ReedProvider } from './providers/ReedProvider'
import { normalizeCompanyName } from '../lib/normalizeCompanyName'
import type { JobBoardProvider } from './providers/types'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

/**
 * The PrismaClient instance used internally by `runJobSync`. Exposed so the
 * CLI entrypoint can close the connection pool cleanly on exit; the Netlify
 * function leaves it open to reuse across warm invocations.
 */
export { prisma as jobSyncPrismaClient }

/**
 * Fetches jobs from all providers UK-wide (no location restriction on the
 * provider search itself — narrowing by city is a frontend search concern,
 * see the `city` arg on the `jobs` GraphQL query) and upserts them into the
 * database, tagging companies with visa sponsorship status.
 *
 * Company.techHubId is required, so every fetched job needs a TechHub to
 * link to — including ones outside the cities we track by name. Each job is
 * matched to a City by checking whether the city's name (e.g. "London",
 * "Bristol") appears in the job's reported location, then linked to a
 * TechHub in that city (providers report locations like "London" or
 * "Manchester, Greater Manchester", not a specific TechHub's own name like
 * "Canary Wharf", so matching on the City enum rather than TechHub.name is
 * what actually lines up with real responses; where a city has multiple
 * TechHubs, the first one found is used). Jobs that don't match any named
 * city fall back to the City.OTHER catch-all TechHub (see schema.prisma),
 * so nothing is dropped for being outside our named cities — sync itself
 * has no city restriction, matching is purely to satisfy the required FK.
 *
 * Shared by the `npm run sync` CLI script and the Netlify scheduled
 * function — keep this free of dotenv/process-exit concerns so it behaves
 * the same in both environments.
 */
export async function runJobSync(): Promise<void> {
  console.log('Fetching visa sponsor list...')
  const sponsorSet = await parseVisaSponsorSheet(process.env.GOVUK_VISA_SPONSOR_URL!)
  console.log(`Loaded ${sponsorSet.size} licensed sponsors.`)

  const techHubs = await prisma.techHub.findMany()
  if (techHubs.length === 0) {
    console.warn('No TechHubs configured — nothing to link jobs to. Aborting sync.')
    return
  }

  // One representative TechHub per City, for linking jobs whose location
  // only tells us the city, not the specific sub-area.
  const hubByCity = new Map<City, { id: string }>()
  for (const hub of techHubs) {
    if (!hubByCity.has(hub.city)) hubByCity.set(hub.city, hub)
  }
  // Named cities only — City.OTHER is a catch-all bucket, not something to
  // text-match a location against.
  const cityLabels = Array.from(hubByCity.keys())
    .filter(city => city !== City.OTHER)
    .map(city => ({
      city,
      label: city.charAt(0) + city.slice(1).toLowerCase(), // e.g. LONDON -> "London"
    }))

  const providers: JobBoardProvider[] = [new AdzunaProvider(), new ReedProvider()]

  for (const provider of providers) {
    const providerName = provider.constructor.name
    let upserted = 0
    let skipped = 0
    let failed = 0

    try {
      console.log(`\n[${providerName}] Fetching jobs UK-wide...`)
      const jobs = await provider.fetchJobs()
      console.log(`[${providerName}] ${jobs.length} jobs retrieved`)

      for (const job of jobs) {
        const location = job.companyLocation.toLowerCase()
        const match = cityLabels.find(c => location.includes(c.label.toLowerCase()))
        const techHub = hubByCity.get(match?.city ?? City.OTHER)
        if (!techHub) {
          // Only reaches here if City.OTHER itself has no TechHub configured
          // yet (e.g. seed hasn't run) — everything else falls back to it.
          skipped++
          continue
        }

        try {
          const normalizedName = normalizeCompanyName(job.companyName)
          const isLicensedSponsor = sponsorSet.has(normalizedName)

          // Upsert Company
          const company = await prisma.company.upsert({
            where: { name: job.companyName },
            update: { isLicensedSponsor },
            create: {
              name: job.companyName,
              isLicensedSponsor,
              techHubId: techHub.id,
            },
          })

          // Upsert Job by jobUrl (unique)
          await prisma.job.upsert({
            where: { jobUrl: job.jobUrl },
            update: {
              title: job.title,
              salaryMin: job.salaryMin,
              salaryMax: job.salaryMax,
              techStack: job.techStack,
              isHybrid: job.isHybrid,
              officeDaysPerWeek: job.officeDaysPerWeek,
            },
            create: {
              title: job.title,
              companyId: company.id,
              salaryMin: job.salaryMin,
              salaryMax: job.salaryMax,
              techStack: job.techStack,
              isHybrid: job.isHybrid,
              officeDaysPerWeek: job.officeDaysPerWeek,
              jobUrl: job.jobUrl,
            },
          })

          upserted++
        } catch (err) {
          console.error(`[${providerName}] Failed to upsert job "${job.title}" at "${job.jobUrl}":`, err)
          failed++
        }
      }
    } catch (err) {
      console.error(`[${providerName}] Failed to fetch jobs:`, err)
    }

    console.log(`[${providerName}] Done — upserted: ${upserted}, skipped: ${skipped}, failed: ${failed}`)
  }

  console.log('\nSync complete.')
}
