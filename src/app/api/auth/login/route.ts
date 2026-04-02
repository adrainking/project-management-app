import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyPassword, createSession } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { username, password } = body

    // 验证必填字段
    if (!username || !password) {
      return NextResponse.json(
        { error: '用户名和密码不能为空' },
        { status: 400 }
      )
    }

    // 查找用户
    const user = await db.user.findUnique({
      where: { username }
    })

    if (!user) {
      return NextResponse.json(
        { error: '用户名或密码错误' },
        { status: 401 }
      )
    }

    // 验证密码
    const isValid = await verifyPassword(password, user.password)

    if (!isValid) {
      return NextResponse.json(
        { error: '用户名或密码错误' },
        { status: 401 }
      )
    }

    // 创建会话
    const sessionUser = {
      id: user.id,
      username: user.username,
      role: user.role
    }

    console.log('[/api/auth/login] About to create session for user:', sessionUser)
    await createSession(sessionUser)

    const response = NextResponse.json({
      message: '登录成功',
      user: sessionUser
    })

    console.log('[/api/auth/login] Response headers:', response.headers)
    return response
  } catch (error) {
    console.error('[/api/auth/login] 登录失败:', error)
    return NextResponse.json(
      { error: '登录失败，请稍后重试' },
      { status: 500 }
    )
  }
}
