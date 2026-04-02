import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { Role } from '@prisma/client'

export async function POST(request: NextRequest) {
  try {
    // 检查是否已存在admin用户
    const existingAdmin = await db.user.findUnique({
      where: { username: 'admin' }
    })

    if (existingAdmin) {
      return NextResponse.json({
        message: '默认管理员账户已存在',
        admin: {
          username: existingAdmin.username,
          role: existingAdmin.role
        }
      })
    }

    // 创建默认管理员
    const hashedPassword = await hashPassword('admin123')
    const admin = await db.user.create({
      data: {
        username: 'admin',
        password: hashedPassword,
        role: Role.ADMIN
      }
    })

    // 初始化注册码配置
    await db.systemConfig.upsert({
      where: { key: 'registration_code' },
      update: {},
      create: {
        key: 'registration_code',
        value: '',
        description: '用户注册时需要填写的注册码'
      }
    })

    return NextResponse.json({
      message: '默认管理员账户创建成功',
      admin: {
        username: admin.username,
        role: admin.role
      },
      note: '默认密码: admin123'
    })
  } catch (error) {
    console.error('初始化失败:', error)
    return NextResponse.json(
      { error: '初始化失败' },
      { status: 500 }
    )
  }
}
