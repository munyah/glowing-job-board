import { render, screen } from '@testing-library/react'
import Home from './page'

const mockUseLazyQuery = jest.fn()
const mockUseQuery = jest.fn()
const mockSetTheme = jest.fn()

jest.mock('@apollo/client', () => ({
  ...jest.requireActual('@apollo/client'),
  gql: jest.requireActual('@apollo/client').gql,
}))

jest.mock('@apollo/client/react', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  useLazyQuery: (...args: unknown[]) => mockUseLazyQuery(...args),
}))

jest.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'light', setTheme: mockSetTheme }),
}))

describe('Home page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseLazyQuery.mockReturnValue([jest.fn(), { data: null, loading: false }])
    mockUseQuery.mockReturnValue({
      data: { commuterTowns: [] },
      loading: false,
    })
  })

  it('renders UK Tech Route heading', () => {
    render(<Home />)
    expect(screen.getByRole('heading', { name: /uk tech route/i })).toBeInTheDocument()
  })

  it('renders ThemeToggle button', () => {
    render(<Home />)
    expect(screen.getByRole('button', { name: /toggle theme/i })).toBeInTheDocument()
  })

  it('renders SearchPanel', () => {
    render(<Home />)
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument()
  })
})
