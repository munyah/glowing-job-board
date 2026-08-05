const SUFFIXES = /\b(limited|ltd|plc|inc|llc|llp|group|holdings|corporation|corp)\.?\s*$/gi

export function normalizeCompanyName(name: string): string {
  return name
    .toLowerCase()
    .replace(SUFFIXES, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
