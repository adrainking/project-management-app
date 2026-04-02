import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { Role } from '@prisma/client'

export interface SessionUser {
  id: string
  username: string
  role: Role
}

// 密码加密（简单实现，生产环境应使用 bcrypt）
export async function hashPassword(password: string): Promise<string> {
  return Buffer.from(password + 'salt').toString('base64')
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  const hashed = await hashPassword(password)
  return hashed === hashedPassword
}

// 创建会话
export async function createSession(user: SessionUser) {
  const cookieStore = await cookies()

  // 强制设置为 false，因为 HTTP 环境下 Secure 标志会导致浏览器拒绝发送 Cookie
  const secure = process.env.USE_HTTPS === 'true'

  console.log('[auth.ts] createSession - user:', user)
  console.log('[auth.ts] createSession - NODE_ENV:', process.env.NODE_ENV)
  console.log('[auth.ts] createSession - USE_HTTPS:', process.env.USE_HTTPS)
  console.log('[auth.ts] createSession - secure should be:', secure)

  cookieStore.set('session', JSON.stringify(user), {
    httpOnly: true,
    secure: secure,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
    domain: '' // 空字符串表示自动使用当前域名
  })

  console.log('[auth.ts] createSession - Cookie set complete')
}

// 获取当前会话用户
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  const session = cookieStore.get('session')

  console.log('[auth.ts] getSession - session cookie exists:', !!session)
  if (session) {
    console.log('[auth.ts] getSession - session value:', session.value)
  }

  if (!session) {
    console.log('[auth.ts] getSession - No session cookie found')
    return null
  }

  try {
    const user = JSON.parse(session.value) as SessionUser
    console.log('[auth.ts] getSession - Parsed user:', user)
    return user
  } catch (error) {
    console.error('[auth.ts] getSession - Failed to parse session:', error)
    return null
  }
}

// 清除会话
export async function clearSession() {
  const cookieStore = await cookies()
  cookieStore.delete('session')
}

// 检查用户权限
export async function checkPermission(requiredRole?: Role): Promise<{ user: SessionUser; hasPermission: boolean }> {
  const user = await getSession()

  if (!user) {
    return { user: null as any, hasPermission: false }
  }

  if (!requiredRole) {
    return { user, hasPermission: true }
  }

  // 管理员有所有权限
  if (user.role === 'ADMIN') {
    return { user, hasPermission: true }
  }

  // 检查角色匹配
  const hasPermission = user.role === requiredRole
  return { user, hasPermission }
}
