import { config } from 'dotenv'
config({ path: '.env.local' })

import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './src/generated/prisma/client'

const connectionString = process.env.DATABASE_URL!
const adapter = new PrismaPg({
  connectionString,
  ssl: { rejectUnauthorized: false },
})
const prisma = new PrismaClient({ adapter } as any)

async function main() {
  const jobs = await (prisma as any).job.findMany()
  console.log('Connection OK. Job count:', jobs.length)
  const hubs = await (prisma as any).techHub.findMany()
  console.log('TechHub count:', hubs.length)
  await (prisma as any).$disconnect()
}

main().catch(console.error)
