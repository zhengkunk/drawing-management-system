import { useState, useCallback } from 'react'
import { type Category } from '../api/categories'

export interface SearchFiltersValue {
  keyword: string
  categoryId: string
  drawingNumber: string
}

interface SearchFiltersProps {
  categories: Category[]
  onSearch: (values: SearchFiltersValue) => void
}

export default function SearchFilters({ categories, onSearch }: SearchFiltersProps) {
  const [keyword, setKeyword] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [drawingNumber, setDrawingNumber] = useState('')

  const handleSearch = useCallback(() => {
    onSearch({ keyword, categoryId, drawingNumber })
  }, [keyword, categoryId, drawingNumber, onSearch])

  const handleClear = useCallback(() => {
    setKeyword('')
    setCategoryId('')
    setDrawingNumber('')
    onSearch({ keyword: '', categoryId: '', drawingNumber: '' })
  }, [onSearch])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }, [handleSearch])

  return (
    <div className="bg-white rounded-lg shadow p-4 mb-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">搜索与筛选</h3>
      <div className="flex flex-wrap gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs text-gray-500 mb-1">关键词</label>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="搜索标题、描述、编号..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="min-w-[180px]">
          <label className="block text-xs text-gray-500 mb-1">分类</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">全部分类</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[180px]">
          <label className="block text-xs text-gray-500 mb-1">图纸编号</label>
          <input
            type="text"
            value={drawingNumber}
            onChange={(e) => setDrawingNumber(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="精确匹配..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            onClick={handleSearch}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            搜索
          </button>
          <button
            onClick={handleClear}
            className="px-4 py-2 bg-gray-200 text-gray-700 text-sm rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400"
          >
            清除
          </button>
        </div>
      </div>
    </div>
  )
}
