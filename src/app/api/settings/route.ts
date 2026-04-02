import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 获取注册码设置
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    // 只有管理员可以查看设置
    if (session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '无权访问' },
        { status: 403 }
      )
    }

    // 使用动态访问来避免类型缓存问题
    const systemConfig = (db as any).systemConfig
    if (!systemConfig) {
      return NextResponse.json(
        { error: 'SystemConfig 模型不可用' },
        { status: 500 }
      )
    }

    const config = await systemConfig.findUnique({
      where: { key: 'registration_code' }
    })

    return NextResponse.json({
      registrationCode: config?.value || ''
    })
  } catch (error) {
    console.error('获取设置失败:', error)
    return NextResponse.json(
      { error: '获取设置失败' },
      { status: 500 }
    )
  }
}

// 更新注册码设置
export async function PUT(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    // 只有管理员可以修改设置
    if (session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '无权访问' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { registrationCode } = body

    if (registrationCode === undefined || registrationCode === null) {
      return NextResponse.json(
        { error: '注册码不能为空' },
        { status: 400 }
      )
    }

    // 使用动态访问来避免类型缓存问题
    const systemConfig = (db as any).systemConfig
    if (!systemConfig) {
      return NextResponse.json(
        { error: 'SystemConfig 模型不可用' },
        { status: 500 }
      )
    }

    // 更新或创建注册码配置
    const config = await systemConfig.upsert({
      where: { key: 'registration_code' },
      update: { value: registrationCode },
      create: {
        key: 'registration_code',
        value: registrationCode,
        description: '用户注册时需要填写的注册码'
      }
    })

    return NextResponse.json({
      message: '注册码更新成功',
      registrationCode: config.value
    })
  } catch (error) {
    console.error('更新设置失败:', error)
    return NextResponse.json(
      { error: '更新设置失败' },
      { status: 500 }
    )
  }
}
