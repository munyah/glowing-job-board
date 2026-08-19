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

const CITIES: { name: string; prismaCity: City }[] = [
  { name: 'London', prismaCity: City.LONDON },
  { name: 'Birmingham', prismaCity: City.BIRMINGHAM },
]

/**
 * Fetches jobs from all providers for all configured cities and upserts
 * them into the database, tagging companies with visa sponsorship status.
 *
 * Shared by the `npm run sync` CLI script and the Netlify scheduled
 * function — keep this free of dotenv/process-exit concerns so it behaves
 * the same in both environments.
 */
export async function runJobSync(): Promise<void> {
  console.log('Fetching visa sponsor list...')
  const sponsorSet = await parseVisaSponsorSheet(process.env.GOVUK_VISA_SPONSOR_URL!)
  console.log(`Loaded ${sponsorSet.size} licensed sponsors.`)

  // Pre-fetch the first TechHub per city for company linking
  const hubsByCity = new Map<City, string>()
  for (const { prismaCity } of CITIES) {
    const hub = await prisma.techHub.findFirst({ where: { city: prismaCity } })
    if (hub) hubsByCity.set(prismaCity, hub.id)
  }

  const providers: JobBoardProvider[] = [new AdzunaProvider(), new ReedProvider()]

  for (const provider of providers) {
    const providerName = provider.constructor.name

    for (const { name: city, prismaCity } of CITIES) {
      let upserted = 0
      let failed = 0

      try {
        console.log(`\n[${providerName}] Fetching jobs for ${city}...`)
        const jobs = await provider.fetchJobs(city)
        console.log(`[${providerName}] ${jobs.length} jobs retrieved for ${city}`)

        const techHubId = hubsByCity.get(prismaCity)
        if (!techHubId) {
          console.warn(`[${providerName}] No TechHub found for city ${city}, skipping.`)
          continue
        }

        for (const job of jobs) {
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
                techHubId,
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
        console.error(`[${providerName}] Failed to fetch jobs for ${city}:`, err)
      }

      console.log(`[${providerName}][${city}] Done — upserted: ${upserted}, failed: ${failed}`)
    }
  }

  console.log('\nSync complete.')
}
