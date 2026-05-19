import { useState, useEffect, useCallback } from 'react'
import {
  getDrawingVersions,
  deleteVersion,
  downloadVersion,
  type DrawingVersion,
  type DrawingVersionsResponse,
} from '../api/drawings'
import VersionUploadForm from './VersionUploadForm'

interface VersionHistoryProps {
  drawingId: string
  currentVersionId?: string
  onVersionChange?: () => void
}

export default function VersionHistory({ drawingId, currentVersionId, onVersionChange }: VersionHistoryProps) {
  const [versions, setVersions] = useState<DrawingVersion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showUpload, setShowUpload] = useState(false)
  const [actionError, setActionError] = useState('')
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadVersions = useCallback(async () => {
    try {
      setLoading(true)
      const data: DrawingVersionsResponse = await getDrawingVersions(drawingId)
      setVersions(data.versions)
      setError('')
    } catch {
      setError('加载版本历史失败')
    } finally {
      setLoading(false)
    }
  }, [drawingId])

  useEffect(() => {
    loadVersions()
  }, [loadVersions])

  const handleDelete = async (versionId: string) => {
    setActionError('')
    setDeletingId(versionId)
    try {
      await deleteVersion(drawingId, versionId)
      await loadVersions()
      onVersionChange?.()
    } catch (err: unknown) {
      if (err instanceof Error && 'response' in err) {
        const axiosErr = err as { response?: { data?: { error?: string } } }
        setActionError(axiosErr.response?.data?.error || '删除版本失败')
      } else {
        setActionError('删除版本失败')
      }
    } finally {
      setDeletingId(null)
    }
  }

  const handleDownload = async (version: DrawingVersion) => {
    setDownloadingId(version.id)
    try {
      const blob = await downloadVersion(drawingId, version.id)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = version.fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch {
      setActionError('下载版本失败')
    } finally {
      setDownloadingId(null)
    }
  }

  const handleUploadSuccess = () => {
    setShowUpload(false)
    loadVersions()
    onVersionChange?.()
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  if (loading && versions.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">版本历史</h3>
        <div className="text-center py-4 text-gray-500">加载中...</div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">版本历史</h3>
        <button
          type="button"
          onClick={() => setShowUpload(!showUpload)}
          className="bg-blue-600 text-white px-3 py-1.5 rounded-md hover:bg-blue-700 text-sm transition-colors"
        >
          {showUpload ? '取消' : '上传新版本'}
        </button>
      </div>

      {error && (
        <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-md p-3 mb-4">
          {error}
        </div>
      )}

      {showUpload && (
        <div className="mb-4">
          <VersionUploadForm
            drawingId={drawingId}
            onSuccess={handleUploadSuccess}
            onCancel={() => setShowUpload(false)}
          />
        </div>
      )}

      {actionError && (
        <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-md p-3 mb-4">
          {actionError}
        </div>
      )}

      <div className="space-y-3">
        {versions.map((version) => {
          const isCurrent = version.id === currentVersionId
          const isOnlyVersion = versions.length === 1
          const canDelete = !isCurrent && !isOnlyVersion

          return (
            <div
              key={version.id}
              className={`border rounded-lg p-4 transition-colors ${
                isCurrent
                  ? 'border-blue-300 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">
                      v{version.versionNumber}
                    </span>
                    {isCurrent && (
                      <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full">
                        当前
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-gray-600 mt-1">{version.fileName}</p>

                  {version.changeDescription && (
                    <p className="text-sm text-gray-500 mt-1 italic">
                      {version.changeDescription}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-400">
                    <span>{formatFileSize(version.fileSize)}</span>
                    <span>.{version.fileType}</span>
                    <span>{new Date(version.createdAt).toLocaleString()}</span>
                    <span>由 {version.createdBy.username}</span>
                  </div>
                </div>

                <div className="flex gap-2 ml-4">
                  <button
                    type="button"
                    onClick={() => handleDownload(version)}
                    disabled={downloadingId === version.id}
                    className="text-sm text-blue-600 hover:text-blue-800 disabled:text-blue-300 transition-colors"
                  >
                    {downloadingId === version.id ? '...' : '下载'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(version.id)}
                    disabled={!canDelete || deletingId === version.id}
                    className={`text-sm transition-colors ${
                      canDelete
                        ? 'text-red-600 hover:text-red-800'
                        : 'text-gray-300 cursor-not-allowed'
                    }`}
                    title={
                      isCurrent
                        ? '无法删除当前版本'
                        : isOnlyVersion
                        ? '无法删除唯一版本'
                        : '删除此版本'
                    }
                  >
                    {deletingId === version.id ? '...' : '删除'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}

        {versions.length === 0 && (
          <div className="text-center py-4 text-gray-500">暂无版本</div>
        )}
      </div>
    </div>
  )
}
