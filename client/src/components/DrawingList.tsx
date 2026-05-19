import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getDrawings, type Drawing } from '../api/drawings'
import { getCategories, type Category } from '../api/categories'
import SearchFilters, { type SearchFiltersValue } from './SearchFilters'

type SortField = 'createdAt' | 'updatedAt' | 'title' | 'drawingNumber'
type SortOrder = 'asc' | 'desc'

export default function DrawingList() {
  const navigate = useNavigate()
  const [drawings, setDrawings] = useState<Drawing[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [sortBy, setSortBy] = useState<SortField>('createdAt')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [filters, setFilters] = useState<SearchFiltersValue>({
    keyword: '',
    categoryId: '',
    drawingNumber: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [drawingsRes, categoriesRes] = await Promise.all([
        getDrawings({
          page,
          limit,
          sortBy,
          sortOrder,
          keyword: filters.keyword || undefined,
          categoryId: filters.categoryId || undefined,
          drawingNumber: filters.drawingNumber || undefined,
        }),
        getCategories(),
      ])
      setDrawings(drawingsRes.drawings)
      setTotal(drawingsRes.total)
      setTotalPages(drawingsRes.totalPages)
      setCategories(categoriesRes.categories)
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取数据失败')
    } finally {
      setLoading(false)
    }
  }, [page, limit, sortBy, sortOrder, filters])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSearch = useCallback((values: SearchFiltersValue) => {
    setPage(1)
    setFilters(values)
  }, [])

  const handleSort = useCallback((field: SortField) => {
    setSortBy((prev) => {
      if (prev === field) {
        setSortOrder((prevOrder) => (prevOrder === 'asc' ? 'desc' : 'asc'))
        return field
      }
      setSortOrder('desc')
      return field
    })
    setPage(1)
  }, [])

  const handlePageChange = useCallback((newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage)
    }
  }, [totalPages])

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const getSortIndicator = (field: SortField) => {
    if (sortBy !== field) return '↕'
    return sortOrder === 'asc' ? '↑' : '↓'
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        错误：{error}
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-800">图纸列表</h2>
        <span className="text-sm text-gray-500">共 {total} 条图纸</span>
      </div>

      <SearchFilters categories={categories} onSearch={handleSearch} />

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="text-gray-500">加载中...</div>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                      onClick={() => handleSort('drawingNumber')}
                    >
                      图纸编号 {getSortIndicator('drawingNumber')}
                    </th>
                    <th
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                      onClick={() => handleSort('title')}
                    >
                      标题 {getSortIndicator('title')}
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      分类
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      当前版本
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      文件大小
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      更新者
                    </th>
                    <th
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                      onClick={() => handleSort('createdAt')}
                    >
                      创建时间 {getSortIndicator('createdAt')}
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {drawings.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                        暂无图纸
                      </td>
                    </tr>
                  ) : (
                    drawings.map((drawing) => (
                      <tr key={drawing.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-mono">
                          <button
                            type="button"
                            onClick={() => navigate(`/drawings/${drawing.id}`)}
                            className="text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            {drawing.drawingNumber}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          <div className="font-medium">{drawing.title}</div>
                          {drawing.description && (
                            <div className="text-xs text-gray-500 truncate max-w-[200px]">
                              {drawing.description}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                            {drawing.category.name}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {drawing.currentVersion ? (
                            <span>v{drawing.currentVersion.versionNumber}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {drawing.currentVersion
                            ? formatFileSize(drawing.currentVersion.fileSize)
                            : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {drawing.createdBy.username}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {formatDate(drawing.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <button
                            type="button"
                            onClick={() => navigate(`/drawings/${drawing.id}`)}
                            className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                          >
                            查看
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-between items-center mt-4 bg-white rounded-lg shadow px-4 py-3">
              <div className="text-sm text-gray-500">
                第 {page} 页，共 {totalPages} 页
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  上一页
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .reduce<number[]>((acc, p, idx, arr) => {
                    if (idx > 0 && p - arr[idx - 1] > 1) {
                      acc.push(-1)
                    }
                    acc.push(p)
                    return acc
                  }, [])
                  .map((p, idx) =>
                    p === -1 ? (
                      <span key={`ellipsis-${idx}`} className="px-2 py-1 text-sm text-gray-400">
                        ...
                      </span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => handlePageChange(p)}
                        className={`px-3 py-1 text-sm border rounded-md ${
                          p === page
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  下一页
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
