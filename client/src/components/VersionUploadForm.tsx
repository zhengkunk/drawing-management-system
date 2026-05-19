import { useState, useRef, type FormEvent, useCallback } from 'react'
import { uploadVersion } from '../api/drawings'
import { useAuth } from '../context/AuthContext'

const ALLOWED_EXTENSIONS = ['dwg', 'dxf', 'pdf', 'jpg', 'jpeg', 'png', 'tiff', 'tif']
const MAX_FILE_SIZE = 100 * 1024 * 1024

function validateFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
    return `不支持的文件类型：.${extension || '未知'}。支持格式：${ALLOWED_EXTENSIONS.join(', ')}`
  }
  if (file.size > MAX_FILE_SIZE) {
    return `文件过大：${(file.size / (1024 * 1024)).toFixed(1)}MB。最大限制为 100MB。`
  }
  return null
}

interface VersionUploadFormProps {
  drawingId: string
  onSuccess: () => void
  onCancel: () => void
}

export default function VersionUploadForm({ drawingId, onSuccess, onCancel }: VersionUploadFormProps) {
  const { user } = useAuth()
  const [file, setFile] = useState<File | null>(null)
  const [changeDescription, setChangeDescription] = useState('')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      handleFileSelect(droppedFile)
    }
  }, [])

  const handleFileSelect = (selectedFile: File) => {
    const validationError = validateFile(selectedFile)
    if (validationError) {
      setError(validationError)
      setFile(null)
      return
    }
    setFile(selectedFile)
    setError('')
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (!file) {
      setError('请选择文件')
      return
    }

    setUploading(true)
    setUploadProgress(0)

    try {
      await uploadVersion(drawingId, file, changeDescription || undefined, (progress) => {
        setUploadProgress(progress)
      })
      onSuccess()
    } catch (err: unknown) {
      if (err instanceof Error && 'response' in err) {
        const axiosErr = err as { response?: { data?: { error?: string } } }
        setError(axiosErr.response?.data?.error || '上传失败')
      } else {
        setError('上传失败')
      }
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  const canUpload = user?.role === 'ENGINEER' || user?.role === 'ADMIN'

  if (!canUpload) {
    return (
      <div className="bg-gray-50 rounded-lg border p-4">
        <p className="text-gray-600 text-sm">您没有上传版本的权限。</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg border p-4 space-y-4">
      <h4 className="font-medium text-gray-800">上传新版本</h4>

      <div
        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
          isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".dwg,.dxf,.pdf,.jpg,.jpeg,.png,.tiff,.tif"
          className="hidden"
          onChange={(e) => {
            const selected = e.target.files?.[0]
            if (selected) handleFileSelect(selected)
          }}
        />
        {file ? (
          <div>
            <p className="text-green-600 font-medium">{file.name}</p>
            <p className="text-sm text-gray-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
          </div>
        ) : (
          <div>
            <p className="text-gray-600">拖拽文件到此处，或点击选择文件</p>
            <p className="text-sm text-gray-400 mt-1">
              支持格式：{ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(', ')}
            </p>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="changeDescription" className="block text-sm font-medium text-gray-700 mb-1">
          变更说明
        </label>
        <textarea
          id="changeDescription"
          value={changeDescription}
          onChange={(e) => setChangeDescription(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          placeholder="描述此版本的变更（可选）"
        />
      </div>

      {error && (
        <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-md p-3">
          {error}
        </div>
      )}

      {uploading && (
        <div className="space-y-1">
          <div className="flex justify-between text-sm text-gray-600">
            <span>上传中...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={uploading || !file}
          className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed transition-colors text-sm"
        >
          {uploading ? '上传中...' : '上传版本'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={uploading}
          className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors text-sm"
        >
          取消
        </button>
      </div>
    </form>
  )
}
