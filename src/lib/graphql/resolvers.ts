import { calculateMonthlyCommuteCost } from '@/lib/monthlyCommuteCost'
import { City, PrismaClient } from '@prisma/client'

interface GraphQLContext {
  prisma: PrismaClient
}

export const resolvers = {
  Query: {
    async jobs(
      _: unknown,
      args: {
        city?: City
        sponsorOnly?: boolean
        minSalary?: number
        maxTravelMinutes?: number
        originTownId?: string
      },
      ctx: GraphQLContext,
    ) {
      const { city, sponsorOnly, minSalary, maxTravelMinutes, originTownId } = args

      const companyFilter: Record<string, unknown> = {}
      if (city) companyFilter.techHub = { city }
      if (sponsorOnly) companyFilter.isLicensedSponsor = true

      const where: Record<string, unknown> = {}
      if (Object.keys(companyFilter).length) where.company = companyFilter
      if (minSalary != null) where.salaryMin = { gte: minSalary }

      const jobs = await ctx.prisma.job.findMany({
        where,
        include: { company: { include: { techHub: true } } },
        take: 50,
        orderBy: { postedAt: 'desc' },
      })

      let commuteMap = new Map<string, (typeof jobs)[0]['company']['techHub'] & {
        id: string; originTownId: string; destinationHubId: string
        durationMinutes: number; anytimeReturnCost: number
        flexiSeasonCost: number | null; monthlyPassCost: number | null
      }>()

      if (originTownId) {
        const routes = await ctx.prisma.commuteRoute.findMany({ where: { originTownId } })
        routes.forEach(r => commuteMap.set(r.destinationHubId, r as any))
      }

      return jobs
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
