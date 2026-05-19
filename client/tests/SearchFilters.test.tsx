import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SearchFilters from '../src/components/SearchFilters'
import type { Category } from '../src/api/categories'

describe('SearchFilters', () => {
  const mockCategories: Category[] = [
    { id: '1', name: 'Mechanical', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
    { id: '2', name: 'Electrical', createdAt: '2024-01-01', updatedAt: '2024-01-01' },
  ]

  it('should render all filter inputs', () => {
    const onSearch = vi.fn()
    render(<SearchFilters categories={mockCategories} onSearch={onSearch} />)

    expect(screen.getByPlaceholderText(/Search title/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/Exact match/i)).toBeInTheDocument()
    expect(screen.getByText('All Categories')).toBeInTheDocument()
    expect(screen.getByText('Search')).toBeInTheDocument()
    expect(screen.getByText('Clear')).toBeInTheDocument()
  })

  it('should render categories in dropdown', () => {
    const onSearch = vi.fn()
    render(<SearchFilters categories={mockCategories} onSearch={onSearch} />)

    expect(screen.getByText('Mechanical')).toBeInTheDocument()
    expect(screen.getByText('Electrical')).toBeInTheDocument()
  })

  it('should call onSearch with values when Search is clicked', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchFilters categories={mockCategories} onSearch={onSearch} />)

    const keywordInput = screen.getByPlaceholderText(/Search title/i)
    await user.type(keywordInput, 'test keyword')

    await user.click(screen.getByText('Search'))

    expect(onSearch).toHaveBeenCalledWith({
      keyword: 'test keyword',
      categoryId: '',
      drawingNumber: '',
    })
  })

  it('should call onSearch with empty values when Clear is clicked', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchFilters categories={mockCategories} onSearch={onSearch} />)

    const keywordInput = screen.getByPlaceholderText(/Search title/i)
    await user.type(keywordInput, 'something')

    await user.click(screen.getByText('Clear'))

    expect(onSearch).toHaveBeenCalledWith({
      keyword: '',
      categoryId: '',
      drawingNumber: '',
    })

    expect(keywordInput).toHaveValue('')
  })

  it('should trigger search on Enter key', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchFilters categories={mockCategories} onSearch={onSearch} />)

    const keywordInput = screen.getByPlaceholderText(/Search title/i)
    await user.type(keywordInput, 'test{enter}')

    expect(onSearch).toHaveBeenCalledWith({
      keyword: 'test',
      categoryId: '',
      drawingNumber: '',
    })
  })

  it('should call onSearch with selected category', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchFilters categories={mockCategories} onSearch={onSearch} />)

    const select = screen.getByRole('combobox')
    await user.selectOptions(select, '1')

    await user.click(screen.getByText('Search'))

    expect(onSearch).toHaveBeenCalledWith({
      keyword: '',
      categoryId: '1',
      drawingNumber: '',
    })
  })

  it('should call onSearch with drawing number', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchFilters categories={mockCategories} onSearch={onSearch} />)

    const drawingNumberInput = screen.getByPlaceholderText(/Exact match/i)
    await user.type(drawingNumberInput, 'DWG-001')

    await user.click(screen.getByText('Search'))

    expect(onSearch).toHaveBeenCalledWith({
      keyword: '',
      categoryId: '',
      drawingNumber: 'DWG-001',
    })
  })
})
