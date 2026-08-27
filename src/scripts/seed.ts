import { config } from 'dotenv'
config({ path: '.env.local' })

import { PrismaClient, City } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const techHubs = [
  { name: 'Central London', city: City.LONDON, lat: 51.5155, lng: -0.0922 },
  { name: 'Canary Wharf', city: City.LONDON, lat: 51.5054, lng: -0.0235 },
  { name: 'White City', city: City.LONDON, lat: 51.5117, lng: -0.2259 },
  { name: 'Birmingham City Centre', city: City.BIRMINGHAM, lat: 52.4796, lng: -1.9026 },
  { name: 'Manchester City Centre', city: City.MANCHESTER, lat: 53.4808, lng: -2.2426 },
  { name: 'Leeds City Centre', city: City.LEEDS, lat: 53.8008, lng: -1.5491 },
  { name: 'Bristol City Centre', city: City.BRISTOL, lat: 51.4545, lng: -2.5879 },
  { name: 'Edinburgh City Centre', city: City.EDINBURGH, lat: 55.9533, lng: -3.1883 },
  // Catch-all for jobs synced from outside the named cities above — see
  // runJobSync.ts and the City.OTHER comment in prisma/schema.prisma.
  { name: 'Other / UK-wide', city: City.OTHER, lat: null, lng: null },
]

const commuterTowns = [
  { name: 'Stourbridge', closestStation: 'Stourbridge Junction' },
  { name: 'Reading', closestStation: 'Reading' },
  { name: 'Milton Keynes', closestStation: 'Milton Keynes Central' },
  { name: 'Coventry', closestStation: 'Coventry' },
  { name: 'Northampton', closestStation: 'Northampton' },
  { name: 'Luton', closestStation: 'Luton' },
  { name: 'Watford', closestStation: 'Watford Junction' },
  { name: 'Slough', closestStation: 'Slough' },
]

type RouteInput = {
  from: string
  to: string
  duration: number
  anytime: number
  flexi: number | null
  monthly: number | null
}

const routes: RouteInput[] = [
  { from: 'Stourbridge',   to: 'Birmingham City Centre', duration: 35, anytime: 12.40, flexi: null,   monthly: 98.00  },
  { from: 'Coventry',      to: 'Birmingham City Centre', duration: 25, anytime: 18.20, flexi: null,   monthly: 148.00 },
  { from: 'Reading',       to: 'Central London',         duration: 55, anytime: 52.00, flexi: 289.00, monthly: null   },
  { from: 'Milton Keynes', to: 'Central London',         duration: 65, anytime: 62.50, flexi: 321.00, monthly: null   },
  { from: 'Northampton',   to: 'Central London',         duration: 75, anytime: 69.80, flexi: 358.00, monthly: null   },
  { from: 'Luton',         to: 'Central London',         duration: 45, anytime: 38.00, flexi: 198.00, monthly: null   },
  { from: 'Watford',       to: 'Central London',         duration: 25, anytime: 24.60, flexi: 128.00, monthly: null   },
  { from: 'Slough',        to: 'Central London',         duration: 30, anytime: 28.80, flexi: 149.00, monthly: null   },
]

async function main() {
  console.log('Seeding tech hubs...')
  for (const hub of techHubs) {
    await prisma.techHub.upsert({
      where: { name: hub.name },
      update: {},
      create: hub,
    })
  }

  const hubRecords = await prisma.techHub.findMany()
  const hubByName = new Map(hubRecords.map(h => [h.name, h]))

  console.log('Seeding commuter towns...')
  for (const town of commuterTowns) {
    await prisma.commuterTown.upsert({
      where: { name: town.name },
      update: {},
      create: town,
    })
  }

  const townRecords = await prisma.commuterTown.findMany()
  const townByName = new Map(townRecords.map(t => [t.name, t]))

  console.log('Seeding commute routes...')
  for (const route of routes) {
    const town = townByName.get(route.from)
    const hub = hubByName.get(route.to)
    if (!town || !hub) {
      console.error(`Skipping route ${route.from} → ${route.to}: not found`)
      continue
    }
    await prisma.commuteRoute.upsert({
      where: {
        originTownId_destinationHubId: {
          originTownId: town.id,
          destinationHubId: hub.id,
        },
      },
      update: {},
      create: {
        originTownId: town.id,
        destinationHubId: hub.id,
        durationMinutes: route.duration,
        anytimeReturnCost: route.anytime,
        flexiSeasonCost: route.flexi,
        monthlyPassCost: route.monthly,
      },
    })
  }

  console.log('Seed complete.')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
