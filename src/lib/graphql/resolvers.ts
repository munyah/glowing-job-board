import { calculateMonthlyCommuteCost } from '@/lib/monthlyCommuteCost'
import { City, PrismaClient } from '@prisma/client'

interface GraphQLContext {
  prisma: PrismaClient
}

export const resolvers = {
  Job: {
    postedAt: (job: { postedAt: Date | string }) =>
      job.postedAt instanceof Date ? job.postedAt.toISOString() : String(job.postedAt),
  },
  Query: {
    async jobs(
      _: unknown,
      args: {
        city?: City
        sponsorOnly?: boolean
        minSalary?: number
        maxTravelMinutes?: number
        originTownId?: string
        page?: number
        pageSize?: number
        sortOrder?: 'ASC' | 'DESC'
      },
      ctx: GraphQLContext,
    ) {
      const { city, sponsorOnly, minSalary, maxTravelMinutes, originTownId, sortOrder } = args
      const page = Math.max(1, args.page ?? 1)
      const pageSize = Math.min(100, Math.max(1, args.pageSize ?? 21))
      const skip = (page - 1) * pageSize

      const companyFilter: Record<string, unknown> = {}
      if (city) companyFilter.techHub = { city }
      if (sponsorOnly) companyFilter.isLicensedSponsor = true

      const where: Record<string, unknown> = {}
      if (Object.keys(companyFilter).length) where.company = companyFilter
      if (minSalary != null) where.salaryMin = { gte: minSalary }

      const [total, jobs] = await Promise.all([
        ctx.prisma.job.count({ where }),
        ctx.prisma.job.findMany({
          where,
          include: { company: { include: { techHub: true } } },
          skip,
          take: pageSize,
          orderBy: { postedAt: sortOrder === 'ASC' ? 'asc' : 'desc' },
        }),
      ])

      const commuteMap = new Map<string, (typeof jobs)[0]['company']['techHub'] & {
        id: string; originTownId: string; destinationHubId: string
        durationMinutes: number; anytimeReturnCost: number
        flexiSeasonCost: number | null; monthlyPassCost: number | null
      }>()

      if (originTownId) {
        const routes = await ctx.prisma.commuteRoute.findMany({ where: { originTownId } })
        routes.forEach(r => commuteMap.set(r.destinationHubId, r as never))
      }

      const filteredJobs = jobs
        .map(job => {
          const commute = commuteMap.get(job.company.techHubId) ?? null
          if (maxTravelMinutes != null && commute && commute.durationMinutes > maxTravelMinutes) {
            return null
          }
          const monthlyCommuteCost = commute
            ? calculateMonthlyCommuteCost(commute.anytimeReturnCost, job.officeDaysPerWeek)
            : null
          return { job, company: job.company, commute, monthlyCommuteCost }
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)

      return { jobs: filteredJobs, total, page, pageSize }
    },

    async commuterTowns(_: unknown, __: unknown, ctx: GraphQLContext) {
      return ctx.prisma.commuterTown.findMany({ orderBy: { name: 'asc' } })
    },

    async techHubs(_: unknown, args: { city?: string }, ctx: GraphQLContext) {
      const where: Record<string, unknown> = {}
      if (args.city) where.city = args.city
      return ctx.prisma.techHub.findMany({ where })
    },
  },
}
