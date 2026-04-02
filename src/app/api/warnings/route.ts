import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 获取所有警告规则（仅管理员可用，用于全局管理）
export async function GET() {
  try {
    const warnings = await db.progressWarning.findMany({
      include: {
        presetFlow: true
      },
      orderBy: { month: 'asc' }
    })

    return NextResponse.json({ warnings })
  } catch (error) {
    console.error('获取所有警告规则失败:', error)
    return NextResponse.json(
      { error: '获取所有警告规则失败' },
      { status: 500 }
    )
  }
}

// 全局创建警告规则（已废弃，应该为每个流程单独创建）
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { month, isEnabled, message, presetFlowId } = body

    if (!month || !message || !presetFlowId) {
      return NextResponse.json(
        { error: '月份、警告消息和流程ID不能为空' },
        { status: 400 }
      )
    }

    const warning = await db.progressWarning.create({
      data: {
        presetFlowId,
        month,
        isEnabled: isEnabled ?? true,
        message
      }
    })

    return NextResponse.json({ warning })
  } catch (error: any) {
    console.error('创建警告规则失败:', error)
    return NextResponse.json(
      { error: error.message || '创建警告规则失败' },
      { status: 500 }
    )
  }
}
