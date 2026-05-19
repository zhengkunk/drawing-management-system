import { useState, useCallback, useRef, type FormEvent, useEffect } from 'react'
import { uploadDrawing } from '../api/drawings'
import type { Category } from '../api/drawings'
import { apiClient } from '../api/client'
import { useAuth } from '../context/AuthContext'

const ALLOWED_EXTENSIONS = ['dwg', 'dxf', 'pdf', 'jpg', 'jpeg', 'png', 'tiff', 'tif']
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'tiff', 'tif']
const MAX_FILE_SIZE = 100 * 1024 * 1024

interface FileInfo {
  file: File
  isValid: boolean
  error?: string
}

function validateFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
    return `不支持的文件类型：.${extension || '未知'}`
  }
  if (file.size > MAX_FILE_SIZE) {
    return `文件过大：${(file.size / (1024 * 1024)).toFixed(1)}MB`
  }
  return null
}

function getFileNameWithoutExtension(fileName: string): string {
  const lastDotIndex = fileName.lastIndexOf('.')
  return lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName
}

export default function DrawingUploadForm({ onSuccess }: { onSuccess?: () => void }) {
  const { user } = useAuth()
  const [categories, setCategories] = useState<Category[]>([])
  const [uploadMode, setUploadMode] = useState<'single' | 'folder'>('single')
  const [file, setFile] = useState<File | null>(null)
  const [folderFiles, setFolderFiles] = useState<FileInfo[]>([])
  const [drawingNumber, setDrawingNumber] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    apiClient.get<{ categories: Category[] }>('/categories')
      .then((res) => setCategories(res.data.categories))
      .catch(() => setCategories([]))
  }, [])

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
    setError('')

    const items = e.dataTransfer.items
    if (items) {
      const fileArray: File[] = []
      for (let i = 0; i < items.length; i++) {
        const item = items[i].webkitGetAsEntry?.()
        if (item?.isFile) {
          const file = items[i].getAsFile()
          if (file) fileArray.push(file)
        } else if (item?.isDirectory) {
          setError('暂不支持文件夹拖拽，请使用文件夹选择按钮')
          return
        }
      }
      if (fileArray.length > 0) {
        handleFilesSelect(fileArray)
      }
    } else {
      const droppedFiles = Array.from(e.dataTransfer.files)
      if (droppedFiles.length > 0) {
        handleFilesSelect(droppedFiles)
      }
    }
  }, [])

  const handleFilesSelect = (files: File[], autoFillFields: boolean = false) => {
    if (uploadMode === 'single') {
      const firstFile = files[0]
      if (firstFile) {
        const validationError = validateFile(firstFile)
        if (validationError) {
          setError(validationError)
          setFile(null)
        } else {
          setFile(firstFile)
          setError('')
          
          if (autoFillFields) {
            const nameWithoutExt = getFileNameWithoutExtension(firstFile.name)
            setDrawingNumber(nameWithoutExt)
            setTitle(nameWithoutExt)
          }
        }
      }
    } else {
      const validFiles: FileInfo[] = []
      const invalidFiles: FileInfo[] = []

      files.forEach(f => {
        const err = validateFile(f)
        if (err) {
          invalidFiles.push({ file: f, isValid: false, error: err })
        } else {
          validFiles.push({ file: f, isValid: true })
        }
      })

      setFolderFiles([...validFiles, ...invalidFiles])
      if (invalidFiles.length > 0) {
        setError(`${invalidFiles.length} 个文件验证失败：${invalidFiles.map(f => f.error).join(', ')}`)
      } else {
        setError('')
      }
      setFile(null)
    }
  }

  const handleSingleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (selected) {
      handleFilesSelect([selected], true)
    }
  }

  const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      handleFilesSelect(files, false)
    }
  }

  const removeFile = (index: number) => {
    setFolderFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (uploadMode === 'single') {
      if (!file) {
        setError('请选择文件')
        return
      }
      if (!drawingNumber.trim()) {
        setError('请输入图纸编号')
        return
      }
      if (!title.trim()) {
        setError('请输入标题')
        return
      }
      if (!categoryId) {
        setError('请选择分类')
        return
      }

      setUploading(true)
      setUploadProgress(0)

      try {
        await uploadDrawing(file, { drawingNumber: drawingNumber.trim(), title: title.trim(), description, categoryId }, (progress) => {
          setUploadProgress(progress)
        })
        setSuccess('图纸上传成功！')
        resetForm()
        onSuccess?.()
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
    } else {
      const validFiles = folderFiles.filter(f => f.isValid)
      if (validFiles.length === 0) {
        setError('请选择有效的文件')
        return
      }
      if (!categoryId) {
        setError('请选择分类')
        return
      }

      setUploading(true)
      setUploadProgress(0)

      let successCount = 0
      let failCount = 0

      for (let i = 0; i < validFiles.length; i++) {
        const fileInfo = validFiles[i]
        const progress = ((i + 1) / validFiles.length) * 100
        setUploadProgress(progress)

        try {
          let num = drawingNumber.trim()
          if (!num) {
            num = getFileNameWithoutExtension(fileInfo.file.name)
          } else if (validFiles.length > 1) {
            num = `${drawingNumber.trim()}-${i + 1}`
          }

          let t = title.trim()
          if (!t) {
            t = getFileNameWithoutExtension(fileInfo.file.name)
          }

          await uploadDrawing(fileInfo.file, {
            drawingNumber: num,
            title: t,
            description: description || `从文件夹上传 - ${fileInfo.file.name}`,
            categoryId,
          })
          successCount++
        } catch {
          failCount++
        }
      }

      if (failCount === 0) {
        setSuccess(`成功上传 ${successCount} 个文件！`)
        resetForm()
        onSuccess?.()
      } else {
        setError(`成功 ${successCount} 个，失败 ${failCount} 个`)
      }

      setUploading(false)
      setUploadProgress(0)
    }
  }

  const resetForm = () => {
    setFile(null)
    setFolderFiles([])
    setDrawingNumber('')
    setTitle('')
    setDescription('')
    setCategoryId('')
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (folderInputRef.current) folderInputRef.current.value = ''
  }

  const switchMode = (mode: 'single' | 'folder') => {
    setUploadMode(mode)
    setFile(null)
    setFolderFiles([])
    setDrawingNumber('')
    setTitle('')
    setDescription('')
    setCategoryId('')
    setError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (folderInputRef.current) folderInputRef.current.value = ''
  }

  const canUpload = user?.role === 'ENGINEER' || user?.role === 'ADMIN'

  if (!canUpload) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-600">您没有上传图纸的权限。</p>
      </div>
    )
  }

  const validFolderFiles = folderFiles.filter(f => f.isValid)

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800">上传图纸</h2>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          <button
            type="button"
            onClick={() => switchMode('single')}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              uploadMode === 'single'
                ? 'bg-white text-gray-800 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            单文件上传
          </button>
          <button
            type="button"
            onClick={() => switchMode('folder')}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              uploadMode === 'folder'
                ? 'bg-white text-gray-800 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            文件夹上传
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 文件上传区域 */}
        {uploadMode === 'single' ? (
          <div
            className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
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
              onChange={handleSingleFileChange}
            />
            {file ? (
              <div>
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 mb-3">
                  <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-green-600 font-medium">{file.name}</p>
                <p className="text-sm text-gray-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setFile(null)
                    setDrawingNumber('')
                    setTitle('')
                    if (fileInputRef.current) fileInputRef.current.value = ''
                  }}
                  className="mt-2 text-sm text-red-500 hover:text-red-700"
                >
                  移除文件
                </button>
              </div>
            ) : (
              <div>
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3" />
                </svg>
                <p className="mt-2 text-gray-600">拖拽文件到此处，或点击选择文件</p>
                <p className="text-sm text-gray-400 mt-1">
                  支持格式：{ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(', ')}
                </p>
                <p className="text-sm text-gray-400">最大文件：100MB</p>
              </div>
            )}
          </div>
        ) : (
          <div
            className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
              isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              ref={folderInputRef}
              type="file"
              webkitdirectory=""
              mozdirectory=""
              multiple
              accept=".dwg,.dxf,.pdf,.jpg,.jpeg,.png,.tiff,.tif"
              className="hidden"
              onChange={handleFolderChange}
            />
            {folderFiles.length > 0 ? (
              <div className="text-left">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-100">
                      <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-gray-800 font-medium">已选择 {validFolderFiles.length} 个文件</p>
                      <p className="text-sm text-gray-500">
                        总大小：{(folderFiles.reduce((sum, f) => sum + f.file.size, 0) / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setFolderFiles([])
                      if (folderInputRef.current) folderInputRef.current.value = ''
                    }}
                    className="text-sm text-red-500 hover:text-red-700"
                  >
                    清空
                  </button>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1 border rounded-lg p-2 bg-gray-50">
                  {folderFiles.map((info, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm py-1 px-2 rounded hover:bg-gray-100">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <svg className={`w-4 h-4 flex-shrink-0 ${info.isValid ? 'text-green-500' : 'text-red-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          {info.isValid ? (
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          ) : (
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          )}
                        </svg>
                        <span className={`truncate ${info.isValid ? 'text-gray-700' : 'text-red-500'}`}>
                          {info.file.name}
                        </span>
                        <span className="text-gray-400 text-xs flex-shrink-0">
                          ({(info.file.size / 1024).toFixed(0)} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeFile(idx)
                        }}
                        className="text-gray-400 hover:text-red-500 ml-2 flex-shrink-0"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div onClick={() => folderInputRef.current?.click()}>
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
                <p className="mt-2 text-gray-600">点击选择文件夹</p>
                <p className="text-sm text-gray-400 mt-1">
                  将上传文件夹中所有支持的图纸文件
                </p>
                <p className="text-sm text-gray-400">
                  支持格式：{ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(', ')}
                </p>
              </div>
            )}
          </div>
        )}

        {/* 表单字段 */}
        {uploadMode === 'single' ? (
          <>
            <div>
              <label htmlFor="drawingNumber" className="block text-sm font-medium text-gray-700 mb-1">
                图纸编号 *
              </label>
              <input
                id="drawingNumber"
                type="text"
                required
                value={drawingNumber}
                onChange={(e) => setDrawingNumber(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="例如：DWG-2024-001（选择文件后自动填充）"
              />
              {file && (
                <p className="text-xs text-gray-400 mt-1">
                  已自动使用文件名：<span className="text-gray-600 font-mono">{getFileNameWithoutExtension(file.name)}</span>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                标题 *
              </label>
              <input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="图纸标题（选择文件后自动填充）"
              />
              {file && (
                <p className="text-xs text-gray-400 mt-1">
                  已自动使用文件名：<span className="text-gray-600 font-mono">{getFileNameWithoutExtension(file.name)}</span>
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <div>
              <label htmlFor="drawingNumber" className="block text-sm font-medium text-gray-700 mb-1">
                图纸编号前缀（可选）
              </label>
              <input
                id="drawingNumber"
                type="text"
                value={drawingNumber}
                onChange={(e) => setDrawingNumber(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="留空则使用文件名作为编号"
              />
              <p className="text-xs text-gray-400 mt-1">多个文件将自动添加序号后缀</p>
            </div>

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                标题前缀（可选）
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="留空则使用文件名作为标题"
              />
            </div>
          </>
        )}

        <div>
          <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
            分类 *
          </label>
          <select
            id="category"
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">请选择分类</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
            描述
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={uploadMode === 'folder' ? '可选描述，将添加到每个文件' : '可选描述'}
          />
        </div>

        {error && (
          <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-md p-3">
            {error}
          </div>
        )}

        {success && (
          <div className="text-green-600 text-sm bg-green-50 border border-green-200 rounded-md p-3">
            {success}
          </div>
        )}

        {uploading && (
          <div className="space-y-1">
            <div className="flex justify-between text-sm text-gray-600">
              <span>上传中...</span>
              <span>{uploadProgress.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={uploading || (uploadMode === 'single' ? !file : validFolderFiles.length === 0)}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed transition-colors"
        >
          {uploading
            ? '上传中...'
            : uploadMode === 'single'
              ? '上传图纸'
              : `上传 ${validFolderFiles.length} 个文件`}
        </button>
      </form>
    </div>
  )
}
