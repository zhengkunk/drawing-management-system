import { useState, useEffect, useCallback, useRef } from 'react'
import { apiClient } from '../api/client'
import { getDownloadUrl } from '../api/drawings'

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'tiff', 'tif']
const PDF_EXTENSIONS = ['pdf']
const CAD_EXTENSIONS = ['dwg', 'dxf']

type FileCategory = 'image' | 'pdf' | 'cad' | 'unknown'

interface DrawingPreviewProps {
  versionId: string
  drawingId: string
  fileType: string
}

function getFileCategory(fileType: string): FileCategory {
  const ext = fileType.toLowerCase()
  if (IMAGE_EXTENSIONS.includes(ext)) return 'image'
  if (PDF_EXTENSIONS.includes(ext)) return 'pdf'
  if (CAD_EXTENSIONS.includes(ext)) return 'cad'
  return 'unknown'
}

export default function DrawingPreview({ versionId, drawingId, fileType }: DrawingPreviewProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const blobUrlRef = useRef<string | null>(null)
  const previewContainerRef = useRef<HTMLDivElement>(null)
  const fileCategory = getFileCategory(fileType)
  const downloadUrl = getDownloadUrl(drawingId, versionId)

  const fetchPreview = useCallback(async (vId: string) => {
    setLoading(true)
    setError(null)
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current)
      blobUrlRef.current = null
    }

    if (fileCategory === 'cad' || fileCategory === 'unknown') {
      setLoading(false)
      return
    }

    try {
      const response = await apiClient.get(`/preview/files/preview/${vId}`, {
        responseType: 'blob',
      })

      if (response.data.type === 'application/json') {
        const text = await response.data.text()
        const json = JSON.parse(text)
        throw new Error(json.error || '预览不可用')
      }

      if (!(response.data instanceof Blob)) {
        throw new Error('返回数据类型不正确')
      }

      if (response.data.size === 0) {
        throw new Error('文件内容为空')
      }

      const url = URL.createObjectURL(response.data)
      blobUrlRef.current = url
      setBlobUrl(url)
      setLoading(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载预览失败'
      console.error('Preview fetch error:', err)
      setError(message)
      setLoading(false)
    }
  }, [fileCategory])

  useEffect(() => {
    fetchPreview(versionId)
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current)
      }
    }
  }, [versionId, fetchPreview])

  const toggleFullscreen = async () => {
    if (!previewContainerRef.current) return

    try {
      if (!document.fullscreenElement) {
        await previewContainerRef.current.requestFullscreen()
        setIsFullscreen(true)
      } else {
        await document.exitFullscreen()
        setIsFullscreen(false)
      }
    } catch (err) {
      console.error('Fullscreen error:', err)
    }
  }

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  const renderPreview = () => {
    if (fileCategory === 'image') {
      return (
        <div className="relative w-full h-full flex items-center justify-center bg-gray-900">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-white text-lg">加载预览中...</div>
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-red-400 text-center">
                <p className="text-lg">{error}</p>
                <p className="text-sm mt-2 text-gray-400">请下载文件后查看。</p>
              </div>
            </div>
          )}
          {blobUrl && (
            <img
              src={blobUrl}
              alt="图纸预览"
              className="max-w-full max-h-full object-contain"
            />
          )}
        </div>
      )
    }

    if (fileCategory === 'pdf') {
      return (
        <div className="relative w-full h-full">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
              <div className="text-gray-500 text-lg">加载预览中...</div>
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
              <div className="text-red-600 text-center">
                <p className="text-lg">{error}</p>
                <p className="text-sm mt-2 text-gray-500">请下载文件后查看。</p>
              </div>
            </div>
          )}
          {blobUrl && (
            <iframe
              src={blobUrl}
              title="PDF 预览"
              className="w-full h-full border-0"
            />
          )}
        </div>
      )
    }

    if (fileCategory === 'cad') {
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100">
          <div className="text-center">
            <svg className="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            <p className="mt-4 text-lg font-medium text-gray-700">CAD 文件暂不支持在线预览</p>
            <p className="mt-1 text-sm text-gray-500">请下载文件后在 CAD 软件中查看</p>
            <a
              href={downloadUrl}
              className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              download
            >
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              下载 .{fileType.toUpperCase()}
            </a>
          </div>
        </div>
      )
    }

    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <svg className="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="mt-4 text-lg font-medium text-gray-700">此文件类型暂不支持在线预览</p>
          <p className="mt-1 text-sm text-gray-500">文件类型：.{fileType}</p>
          <a
            href={downloadUrl}
            className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            download
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            下载文件
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="flex justify-between items-center px-4 py-3 border-b">
        <h3 className="text-lg font-semibold text-gray-800">预览</h3>
        <div className="flex gap-2">
          <a
            href={downloadUrl}
            className="inline-flex items-center px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
            download
          >
            <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            下载
          </a>
          {(fileCategory === 'image' || fileCategory === 'pdf') && (
            <button
              type="button"
              onClick={toggleFullscreen}
              className={`inline-flex items-center px-3 py-1.5 text-sm rounded-md transition-colors ${
                isFullscreen
                  ? 'bg-white/20 text-white hover:bg-white/30'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {isFullscreen ? (
                <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5M15 15l5.25 5.25" />
                </svg>
              ) : (
                <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              )}
              {isFullscreen ? '退出全屏' : '全屏'}
            </button>
          )}
        </div>
      </div>
      <div ref={previewContainerRef} className={`${isFullscreen ? 'h-screen' : 'h-[500px]'} bg-black`}>
        {renderPreview()}
      </div>
    </div>
  )
}
