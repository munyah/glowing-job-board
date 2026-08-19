import type { Config } from '@netlify/functions'
import { runJobSync } from '../../src/scripts/runJobSync'

// Runs the same job-sync logic as `npm run sync` (see src/scripts/runJobSync.ts),
// on a schedule, inside Netlify's serverless environment. Scheduled functions
// require every env var used by runJobSync (DATABASE_URL, GOVUK_VISA_SPONSOR_URL,
// ADZUNA_APP_ID, ADZUNA_API_KEY, REED_API_KEY) to be set in the Netlify site's
// environment variables — .env.local is not read here.
const handler = async () => {
  await runJobSync()
}

export default handler

export const config: Config = {
  schedule: '@daily',
  // Plain scheduled functions cap out at 30s; syncing two providers across
  // two cities can run well past that, so this runs as a background
  // function instead (up to 15 minutes, no return value/response).
  background: true,
}
