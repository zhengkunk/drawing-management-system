import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getDrawings } from '../api/drawings'
import { getCategories } from '../api/categories'
import { getUsers } from '../api/users'

const DocumentIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
)

const FolderIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
  </svg>
)

const UsersIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m3-3.807a4 4 0 10-4.792 0" />
  </svg>
)

const UploadIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m0 0l4 4" />
  </svg>
)

const UserCogIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
)

const ArrowRightIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
)

interface StatCardProps {
  title: string
  value: number | string
  icon: React.ReactNode
  color: string
}

function StatCard({ title, value, icon, color }: StatCardProps) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`${color}`}>{icon}</div>
      </div>
    </div>
  )
}

interface QuickActionProps {
  label: string
  to: string
  icon: React.ReactNode
  color: string
}

function QuickAction({ label, to, icon, color }: QuickActionProps) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg text-white font-medium transition-colors hover:opacity-90 ${color}`}
    >
      {icon}
      <span>{label}</span>
      <ArrowRightIcon />
    </Link>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [totalDrawings, setTotalDrawings] = useState(0)
  const [totalCategories, setTotalCategories] = useState(0)
  const [totalUsers, setTotalUsers] = useState(0)
  const [recentDrawings, setRecentDrawings] = useState<Array<{
    id: string
    title: string
    drawingNumber: string
    createdAt: string
    createdBy: { username: string }
  }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      setError(null)
      try {
        const promises = [
          getDrawings({ page: 1, limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
          getCategories(),
        ]

        if (user?.role === 'ADMIN') {
          promises.push(getUsers({ page: 1, limit: 1 }))
        } else {
          promises.push(Promise.resolve({ total: 0, users: [] }))
        }

        const [drawingsRes, categoriesRes, usersRes] = await Promise.all(promises)
        setTotalDrawings(drawingsRes.total)
        setRecentDrawings(drawingsRes.drawings.map((d) => ({
          id: d.id,
          title: d.title,
          drawingNumber: d.drawingNumber,
          createdAt: d.createdAt,
          createdBy: d.createdBy,
        })))
        setTotalCategories(categoriesRes.categories.length)
        setTotalUsers(usersRes.total)
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载仪表盘数据失败')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [user])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-gray-500">加载中...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">仪表盘</h2>
        <p className="text-gray-500 mt-1">欢迎回来，{user?.username}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="图纸总数"
          value={totalDrawings}
          icon={<DocumentIcon />}
          color="text-blue-600"
        />
        <StatCard
          title="分类总数"
          value={totalCategories}
          icon={<FolderIcon />}
          color="text-green-600"
        />
        <StatCard
          title="用户总数"
          value={totalUsers}
          icon={<UsersIcon />}
          color="text-purple-600"
        />
      </div>

      {(user?.role === 'ENGINEER' || user?.role === 'ADMIN') && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">快捷操作</h3>
          <div className="flex flex-wrap gap-3">
            {(user?.role === 'ENGINEER' || user?.role === 'ADMIN') && (
              <QuickAction
                label="上传图纸"
                to="/upload"
                icon={<UploadIcon />}
                color="bg-blue-600"
              />
            )}
            {user?.role === 'ADMIN' && (
              <QuickAction
                label="用户管理"
                to="/admin/users"
                icon={<UserCogIcon />}
                color="bg-purple-600"
              />
            )}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-3">最近上传</h3>
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {recentDrawings.length === 0 ? (
            <div className="p-6 text-center text-gray-500">暂无图纸数据</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    图纸编号
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    标题
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    上传人
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    上传时间
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentDrawings.map((drawing) => (
                  <tr
                    key={drawing.id}
                    className="hover:bg-gray-50 cursor-pointer"
                    onClick={() => window.location.href = `/drawings/${drawing.id}`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {drawing.drawingNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {drawing.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {drawing.createdBy.username}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(drawing.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
