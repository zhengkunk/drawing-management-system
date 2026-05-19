import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(identifier, password)
      window.location.href = '/'
    } catch (err: unknown) {
      if (err instanceof Error && 'response' in err) {
        const axiosErr = err as { response?: { data?: { error?: string } } }
        setError(axiosErr.response?.data?.error || '用户名或密码错误')
      } else {
        setError('用户名或密码错误')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] grid-pattern flex items-center justify-center px-4 relative overflow-hidden">
      {/* 装饰背景球 */}
      <div className="geo-orb geo-orb-1" />
      <div className="geo-orb geo-orb-2" />
      <div className="geo-orb geo-orb-3" />
      
      {/* 顶部和底部霓虹线 */}
      <div className="neon-line-top" />
      <div className="neon-line-bottom" />

      {/* 登录卡片 */}
      <div className="relative z-10 w-full max-w-md">
        {/* 卡片主体 */}
        <div className="glass-card neon-border p-8">
          {/* 顶部渐变装饰线 */}
          <div className="absolute -top-px left-8 right-8 h-px bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
          
          {/* Logo/标题区域 */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 border border-white/10 mb-4">
              <svg className="w-8 h-8 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-2.25-1.313M21 7.5v2.25m0-2.25l-2.25 1.313M3 7.5l2.25-1.313M3 7.5l2.25 1.313M3 7.5v2.25m9 3l-2.25-1.313M12 12.75l-2.25 1.313M12 12.75V15m0 6.75l2.25-1.313M12 21.75V19.5m0 2.25l-2.25-1.313m0-16.875L12 2.25l2.25 1.313M21 16.5l-2.25-1.313M21 16.5v2.25m0-2.25l2.25-1.313M3 16.5l2.25-1.313M3 16.5v2.25m0-2.25L3 16.5m13.5-9l2.25-1.313M16.5 7.5l-2.25 1.313M16.5 7.5V9.75m-4.5 3l2.25-1.313M12 10.25v2.25m0-2.25l-2.25 1.313m-4.5-3L3 8.813M3 10.25l2.25 1.313M3 10.25V7.5m4.5 3L9.75 9.75M9.75 10.25L7.5 10.25m12-3l2.25-1.313M16.5 7.5l-2.25 1.313M16.5 7.5V9.75m-4.5 3l2.25-1.313M12 10.25v2.25m0-2.25l-2.25 1.313m-4.5-3L3 8.813M12 18.75l-2.25-1.313M12 18.75v2.25m0-2.25l2.25 1.313M12 18.75l2.25-1.313M12 18.75V16.5m-4.5 3l-2.25-1.313M7.5 16.5l2.25 1.313M7.5 16.5V18.75m9-3l-2.25 1.313M16.5 16.5l2.25-1.313M16.5 16.5v2.25m0-2.25l-2.25 1.313" />
              </svg>
            </div>
            <h1 className="text-2xl font-semibold gradient-text tracking-tight">
              设备图纸管理系统
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              安全登录您的账户以继续
            </p>
          </div>

          {/* 登录表单 */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="identifier" className="tech-label">
                邮箱或用户名
              </label>
              <input
                id="identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="tech-input w-full px-4 py-3 rounded-xl"
                placeholder="请输入邮箱或用户名"
              />
            </div>

            <div>
              <label htmlFor="password" className="tech-label">
                密码
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="tech-input w-full px-4 py-3 rounded-xl"
                placeholder="请输入密码"
              />
            </div>

            {error && (
              <div className="error-alert" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`neon-button w-full py-3 rounded-xl text-base ${loading ? 'pulse-loading' : ''}`}
            >
              <span>{loading ? '登录中...' : '登录'}</span>
            </button>
          </form>

          {/* 底部安全标识 */}
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
            <span>银行级安全保障</span>
          </div>
        </div>
      </div>
    </div>
  )
}
