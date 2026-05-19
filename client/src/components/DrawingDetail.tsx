import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getDrawing, type Drawing } from '../api/drawings'
import DrawingPreview from './DrawingPreview'
import VersionHistory from './VersionHistory'

export default function DrawingDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [drawing, setDrawing] = useState<Drawing | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDrawing = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const response = await getDrawing(id)
      setDrawing(response.drawing)
    } catch {
      setError('加载图纸详情失败')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDrawing()
  }, [loadDrawing])

  const handleVersionChange = async () => {
    await loadDrawing()
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  if (loading) {
    return (
      <div className="text-center text-gray-500 py-8">加载中...</div>
    )
  }

  if (error || !drawing) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        {error || '未找到图纸'}
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center px-3 py-2 text-sm bg-white text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
        >
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-6 7h18" />
          </svg>
          返回列表
        </button>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-gray-900">{drawing.title}</h1>
          <p className="text-sm text-gray-500 mt-1">图纸编号：{drawing.drawingNumber}</p>
        </div>

        {drawing.description && (
          <div className="mb-4">
            <p className="text-gray-600">{drawing.description}</p>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-500">分类</span>
            <p className="font-medium text-gray-900">{drawing.category.name}</p>
          </div>
          <div>
            <span className="text-gray-500">当前版本</span>
            <p className="font-medium text-gray-900">
              {drawing.currentVersion ? `v${drawing.currentVersion.versionNumber}` : '-'}
            </p>
          </div>
          <div>
            <span className="text-gray-500">文件类型</span>
            <p className="font-medium text-gray-900">
              {drawing.currentVersion ? `.${drawing.currentVersion.fileType}` : '-'}
            </p>
          </div>
          <div>
            <span className="text-gray-500">文件大小</span>
            <p className="font-medium text-gray-900">
              {drawing.currentVersion ? formatFileSize(drawing.currentVersion.fileSize) : '-'}
            </p>
          </div>
          <div>
            <span className="text-gray-500">创建者</span>
            <p className="font-medium text-gray-900">{drawing.createdBy.username}</p>
          </div>
          <div>
            <span className="text-gray-500">创建时间</span>
            <p className="font-medium text-gray-900">
              {new Date(drawing.createdAt).toLocaleString()}
            </p>
          </div>
          <div>
            <span className="text-gray-500">最后更新</span>
            <p className="font-medium text-gray-900">
              {new Date(drawing.updatedAt).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {drawing.currentVersion && (
        <div className="mb-6">
          <DrawingPreview
            versionId={drawing.currentVersion.id}
            drawingId={drawing.id}
            fileType={drawing.currentVersion.fileType}
          />
        </div>
      )}

      <div className="mb-6">
        <VersionHistory
          drawingId={drawing.id}
          currentVersionId={drawing.currentVersionId}
          onVersionChange={handleVersionChange}
        />
      </div>
    </div>
  )
}
