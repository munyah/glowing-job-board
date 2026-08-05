import * as XLSX from 'xlsx'

export function createSponsorFixture(): ArrayBuffer {
  const data = [
    ['Organisation Name', 'Town/City', 'County', 'Type & Rating', 'Route'],
    ['Acme Limited',      'London',   'Greater London', 'Worker', 'Worker'],
    ['TechCorp PLC',      'Manchester', 'Greater Manchester', 'Worker', 'Worker'],
    ['Student Academy',   'Bristol',  'Avon', 'Student', 'Student'],
  ]
  const ws = XLSX.utils.aoa_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
}
