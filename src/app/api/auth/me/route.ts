import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'

export async function GET() {
  console.log('[/api/auth/me] Request received')

  try {
    const user = await getSession()

    if (!user) {
      console.log('[/api/auth/me] No user found, returning 401')
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      )
    }

    console.log('[/api/auth/me] User found:', user)
    return NextResponse.json({ user })
  } catch (error) {
    console.error('[/api/auth/me] 获取用户信息失败:', error)
    return NextResponse.json(
      { error: '获取用户信息失败' },
      { status: 500 }
    )
  }
}
