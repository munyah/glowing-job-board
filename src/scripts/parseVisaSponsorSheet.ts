import * as XLSX from 'xlsx'
import { normalizeCompanyName } from '@/lib/normalizeCompanyName'

export async function parseVisaSponsorSheet(url: string): Promise<Set<string>> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to fetch sponsor sheet: ${response.status}`)

  const buffer = await response.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })
  if (!workbook.SheetNames.length) throw new Error('Workbook has no sheets')
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet)

  const names = new Set<string>()
  for (const row of rows) {
    const orgName = row['Organisation Name']
    if (orgName) names.add(normalizeCompanyName(orgName))
  }
  return names
}
