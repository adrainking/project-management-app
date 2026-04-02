import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, createSession } from '@/lib/auth'
import { Role } from '@prisma/client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { username, password, role, registrationCode } = body

    // 验证必填字段
    if (!username || !password || !role) {
      return NextResponse.json(
        { error: '用户名、密码和角色不能为空' },
        { status: 400 }
      )
    }

    // 验证注册码
    const config = await db.systemConfig.findUnique({
      where: { key: 'registration_code' }
    })

    if (!config || !config.value) {
      return NextResponse.json(
        { error: '注册系统尚未配置，请联系管理员' },
        { status: 400 }
      )
    }

    if (registrationCode !== config.value) {
      return NextResponse.json(
        { error: '注册码错误，请检查后重试' },
        { status: 400 }
      )
    }

    // 验证角色
    if (!['REPRESENTATIVE', 'MANAGER', 'ADMIN'].includes(role)) {
      return NextResponse.json(
        { error: '无效的角色' },
        { status: 400 }
      )
    }

    // 验证密码长度
    if (password.length < 6) {
      return NextResponse.json(
        { error: '密码长度至少6位' },
        { status: 400 }
      )
    }

    // 检查用户名是否已存在
    const existingUser = await db.user.findUnique({
      where: { username }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: '用户名已存在' },
        { status: 400 }
      )
    }

    // 加密密码
    const hashedPassword = await hashPassword(password)

    // 创建用户
    const user = await db.user.create({
      data: {
        username,
        password: hashedPassword,
        role: role as Role
      }
    })

    // 创建会话
    const sessionUser = {
      id: user.id,
      username: user.username,
      role: user.role
    }
    await createSession(sessionUser)

    return NextResponse.json({
      message: '注册成功',
      user: sessionUser
    })
  } catch (error) {
    console.error('注册失败:', error)
    return NextResponse.json(
      { error: '注册失败，请稍后重试' },
      { status: 500 }
    )
  }
}
