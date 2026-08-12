/**
 * @jest-environment node
 */
import { resolvers } from '@/lib/graphql/resolvers'
import { City } from '@prisma/client'

const mockPrisma = {
  job: { findMany: jest.fn(), count: jest.fn() },
  commuterTown: { findMany: jest.fn() },
  techHub: { findMany: jest.fn() },
  commuteRoute: { findMany: jest.fn() },
}

const ctx = { prisma: mockPrisma as any }

const sampleHub = { id: 'hub-1', name: 'Central London', city: City.LONDON, lat: 51.5, lng: -0.09 }
const sampleCompany = {
  id: 'co-1', name: 'Acme Ltd', industry: 'Tech',
  isLicensedSponsor: true, licenseType: 'A', techHubId: 'hub-1', techHub: sampleHub,
  createdAt: new Date(), updatedAt: new Date(),
}
const sampleJob = {
  id: 'job-1', title: 'Senior Engineer', companyId: 'co-1', company: sampleCompany,
  salaryMin: 60000, salaryMax: 80000, techStack: ['React', 'TypeScript'],
  isHybrid: true, officeDaysPerWeek: 2, jobUrl: 'https://example.com/job-1',
  postedAt: new Date(),
}
const sampleRoute = {
  id: 'route-1', originTownId: 'town-1', destinationHubId: 'hub-1',
  durationMinutes: 55, anytimeReturnCost: 52.0, flexiSeasonCost: 289.0, monthlyPassCost: null,
}

beforeEach(() => jest.clearAllMocks())

describe('jobs resolver', () => {
  beforeEach(() => {
    mockPrisma.job.count.mockResolvedValue(1)
  })

  it('returns job results with monthlyCommuteCost when originTownId provided', async () => {
    mockPrisma.job.findMany.mockResolvedValue([sampleJob])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([sampleRoute])

    const page = await (resolvers.Query.jobs as Function)(
      null,
      { originTownId: 'town-1' },
      ctx,
    )

    expect(page.jobs).toHaveLength(1)
    expect(page.jobs[0].monthlyCommuteCost).toBeCloseTo(52.0 * 2 * 4) // 416
    expect(page.jobs[0].commute).toEqual(sampleRoute)
    expect(page.total).toBe(1)
    expect(page.page).toBe(1)
    expect(page.pageSize).toBe(20)
  })

  it('filters by sponsorOnly', async () => {
    mockPrisma.job.findMany.mockResolvedValue([sampleJob])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([])

    await (resolvers.Query.jobs as Function)(null, { sponsorOnly: true }, ctx)

    expect(mockPrisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          company: expect.objectContaining({ isLicensedSponsor: true }),
        }),
      }),
    )
  })

  it('filters by minSalary', async () => {
    mockPrisma.job.findMany.mockResolvedValue([])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([])

    await (resolvers.Query.jobs as Function)(null, { minSalary: 41700 }, ctx)

    expect(mockPrisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ salaryMin: { gte: 41700 } }),
      }),
    )
  })

  it('excludes jobs exceeding maxTravelMinutes when commute exists', async () => {
    const slowRoute = { ...sampleRoute, durationMinutes: 90 }
    mockPrisma.job.findMany.mockResolvedValue([sampleJob])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([slowRoute])

    const page = await (resolvers.Query.jobs as Function)(
      null,
      { originTownId: 'town-1', maxTravelMinutes: 60 },
      ctx,
    )

    expect(page.jobs).toHaveLength(0)
  })

  it('uses page and pageSize for pagination', async () => {
    mockPrisma.job.findMany.mockResolvedValue([])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([])

    await (resolvers.Query.jobs as Function)(null, { page: 3, pageSize: 10 }, ctx)

    expect(mockPrisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    )
  })

  it('defaults to descending postedAt order when sortOrder is not provided', async () => {
    mockPrisma.job.findMany.mockResolvedValue([])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([])

    await (resolvers.Query.jobs as Function)(null, {}, ctx)

    expect(mockPrisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { postedAt: 'desc' } }),
    )
  })

  it('sorts descending when sortOrder is DESC', async () => {
    mockPrisma.job.findMany.mockResolvedValue([])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([])

    await (resolvers.Query.jobs as Function)(null, { sortOrder: 'DESC' }, ctx)

    expect(mockPrisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { postedAt: 'desc' } }),
    )
  })

  it('sorts ascending when sortOrder is ASC', async () => {
    mockPrisma.job.findMany.mockResolvedValue([])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([])

    await (resolvers.Query.jobs as Function)(null, { sortOrder: 'ASC' }, ctx)

    expect(mockPrisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { postedAt: 'asc' } }),
    )
  })
})

describe('Job.postedAt resolver', () => {
  it('serializes a Date to an ISO string', () => {
    const date = new Date('2026-08-01T09:00:00.000Z')
    const result = (resolvers.Job.postedAt as (job: { postedAt: Date }) => string)({ postedAt: date })
    expect(result).toBe('2026-08-01T09:00:00.000Z')
  })

  it('passes through a value that is already a string', () => {
    const result = (resolvers.Job.postedAt as (job: { postedAt: string }) => string)({ postedAt: '2026-08-01T09:00:00.000Z' })
    expect(result).toBe('2026-08-01T09:00:00.000Z')
  })
})

describe('commuterTowns resolver', () => {
  it('returns all commuter towns', async () => {
    const towns = [{ id: 't1', name: 'Reading', closestStation: 'Reading' }]
    mockPrisma.commuterTown.findMany.mockResolvedValue(towns)

    const result = await (resolvers.Query.commuterTowns as Function)(null, {}, ctx)

    expect(result).toEqual(towns)
  })
})

describe('techHubs resolver', () => {
  it('returns all hubs when no city filter', async () => {
    mockPrisma.techHub.findMany.mockResolvedValue([sampleHub])
    const result = await (resolvers.Query.techHubs as Function)(null, {}, ctx)
    expect(result).toEqual([sampleHub])
    expect(mockPrisma.techHub.findMany).toHaveBeenCalledWith({ where: {} })
  })

  it('filters hubs by city', async () => {
    mockPrisma.techHub.findMany.mockResolvedValue([sampleHub])
    await (resolvers.Query.techHubs as Function)(null, { city: 'LONDON' }, ctx)
    expect(mockPrisma.techHub.findMany).toHaveBeenCalledWith({ where: { city: 'LONDON' } })
  })
})
