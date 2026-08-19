import { config } from 'dotenv'
config({ path: '.env.local' })

import { runJobSync, jobSyncPrismaClient } from './runJobSync'

runJobSync()
  .catch(console.error)
  .finally(() => jobSyncPrismaClient.$disconnect())
