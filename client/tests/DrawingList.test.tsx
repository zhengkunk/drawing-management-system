import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DrawingList from '../src/components/DrawingList'
import * as drawingsApi from '../src/api/drawings'
import * as categoriesApi from '../src/api/categories'

vi.mock('../src/api/drawings', () => ({
  getDrawings: vi.fn(),
}))

vi.mock('../src/api/categories', () => ({
  getCategories: vi.fn(),
}))

function renderWithRouter(component: React.ReactElement) {
  return render(
    <MemoryRouter>
      {component}
    </MemoryRouter>,
  )
}

describe('DrawingList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(drawingsApi.getDrawings).mockResolvedValue({
      drawings: [
        {
          id: '1',
          drawingNumber: 'DWG-001',
          title: 'Test Drawing 1',
          description: 'Description 1',
          category: { id: '1', name: 'Mechanical' },
          currentVersion: {
            id: 'v1',
            versionNumber: 1,
            fileName: 'test.pdf',
            fileSize: 1024,
            fileType: 'pdf',
            createdAt: '2024-01-01',
            createdBy: { id: 'u1', username: 'user1' },
          },
          createdBy: { id: 'u1', username: 'user1', email: 'u@test.com' },
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        },
        {
          id: '2',
          drawingNumber: 'DWG-002',
          title: 'Test Drawing 2',
          category: { id: '2', name: 'Electrical' },
          currentVersion: {
            id: 'v2',
            versionNumber: 3,
            fileName: 'test2.pdf',
            fileSize: 2048,
            fileType: 'pdf',
            createdAt: '2024-01-02',
            createdBy: { id: 'u2', username: 'user2' },
          },
          createdBy: { id: 'u2', username: 'user2', email: 'u2@test.com' },
          createdAt: '2024-01-02',
          updatedAt: '2024-01-02',
        },
      ],
      total: 2,
      page: 1,
      limit: 10,
      totalPages: 1,
    })

    vi.mocked(categoriesApi.getCategories).mockResolvedValue({
      categories: [
        { id: '1', name: 'Mechanical', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
        { id: '2', name: 'Electrical', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
      ],
    })
  })

  it('should render drawing list title', async () => {
    renderWithRouter(<DrawingList />)

    expect(screen.getByText('Drawing List')).toBeInTheDocument()
  })

  it('should render drawing data after loading', async () => {
    renderWithRouter(<DrawingList />)

    await waitFor(() => {
      expect(screen.getByText('DWG-001')).toBeInTheDocument()
    })

    expect(screen.getByText('Test Drawing 1')).toBeInTheDocument()
    expect(screen.getByText('Mechanical')).toBeInTheDocument()
    expect(screen.getByText('v1')).toBeInTheDocument()
  })

  it('should show total count', async () => {
    renderWithRouter(<DrawingList />)

    await waitFor(() => {
      expect(screen.getByText('Total: 2 drawings')).toBeInTheDocument()
    })
  })

  it('should render search filters', async () => {
    renderWithRouter(<DrawingList />)

    expect(screen.getByText('Search & Filters')).toBeInTheDocument()
  })

  it('should render table headers', async () => {
    renderWithRouter(<DrawingList />)

    await waitFor(() => {
      expect(screen.getByText('Drawing Number')).toBeInTheDocument()
      expect(screen.getByText('Title')).toBeInTheDocument()
      expect(screen.getByText('Category')).toBeInTheDocument()
      expect(screen.getByText('Current Version')).toBeInTheDocument()
      expect(screen.getByText('File Size')).toBeInTheDocument()
      expect(screen.getByText('Actions')).toBeInTheDocument()
    })
  })

  it('should show empty state when no drawings', async () => {
    vi.mocked(drawingsApi.getDrawings).mockResolvedValueOnce({
      drawings: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    })

    renderWithRouter(<DrawingList />)

    await waitFor(() => {
      expect(screen.getByText('No drawings found')).toBeInTheDocument()
    })
  })

  it('should show error state when API fails', async () => {
    vi.mocked(drawingsApi.getDrawings).mockRejectedValueOnce(
      new Error('API Error'),
    )

    renderWithRouter(<DrawingList />)

    await waitFor(() => {
      expect(screen.getByText(/Error:/)).toBeInTheDocument()
    })
  })
})
