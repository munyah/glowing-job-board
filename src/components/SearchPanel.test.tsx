import { render, screen, fireEvent } from '@testing-library/react'
import { SearchPanel } from './SearchPanel'

const mockUseLazyQuery = jest.fn()
const mockUseQuery = jest.fn()
const mockSearch = jest.fn()

jest.mock('@apollo/client', () => ({
  ...jest.requireActual('@apollo/client'),
  gql: jest.requireActual('@apollo/client').gql,
}))

jest.mock('@apollo/client/react', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  useLazyQuery: (...args: unknown[]) => mockUseLazyQuery(...args),
}))

describe('SearchPanel', () => {
  const onResults = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseLazyQuery.mockReturnValue([mockSearch, { data: null, loading: false }])
    mockUseQuery.mockReturnValue({
      data: {
        commuterTowns: [
          { id: '1', name: 'Guildford' },
          { id: '2', name: 'Reading' },
        ],
      },
      loading: false,
    })
  })

  it('renders origin town select', () => {
    render(<SearchPanel onResults={onResults} />)
    expect(screen.getByRole('combobox', { name: /origin town/i })).toBeInTheDocument()
  })

  it('renders city select', () => {
    render(<SearchPanel onResults={onResults} />)
    expect(screen.getByRole('combobox', { name: /city/i })).toBeInTheDocument()
  })

  it('renders max travel select', () => {
    render(<SearchPanel onResults={onResults} />)
    expect(screen.getByRole('combobox', { name: /max travel/i })).toBeInTheDocument()
  })

  it('shows visa sponsorship toggle', () => {
    render(<SearchPanel onResults={onResults} />)
    expect(screen.getByRole('checkbox', { name: /visa sponsorship/i })).toBeInTheDocument()
  })

  it('minSalary defaults to 41700', () => {
    render(<SearchPanel onResults={onResults} />)
    const input = screen.getByLabelText(/min salary/i) as HTMLInputElement
    expect(input.value).toBe('41700')
  })

  it('submit calls search query', () => {
    render(<SearchPanel onResults={onResults} />)
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    expect(mockSearch).toHaveBeenCalled()
  })
})
