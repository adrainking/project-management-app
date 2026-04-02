import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 获取指定流程的所有警告规则
export async function GET(
  request: Request,
  { params }: { params: Promise<{ flowId: string }> }
) {
  try {
    const { flowId } = await params
    const warnings = await db.progressWarning.findMany({
      where: { presetFlowId: flowId },
      orderBy: { month: 'asc' }
    })

    return NextResponse.json({ warnings })
  } catch (error) {
    console.error('获取流程警告规则失败:', error)
    return NextResponse.json(
      { error: '获取流程警告规则失败' },
      { status: 500 }
    )
  }
}

// 为指定流程创建警告规则
export async function POST(
  request: Request,
  { params }: { params: Promise<{ flowId: string }> }
) {
  try {
    const { flowId } = await params
    const body = await request.json()
    const { month, isEnabled, message, targetSubFlowId, targetBranchFlowId } = body

    if (!month || !message) {
      return NextResponse.json(
        { error: '月份和警告消息不能为空' },
        { status: 400 }
      )
    }

    const warning = await db.progressWarning.create({
      data: {
        presetFlowId: flowId,
        month,
        isEnabled: isEnabled ?? true,
        message,
        targetSubFlowId,
        targetBranchFlowId
      }
    })

    return NextResponse.json({ warning })
  } catch (error: any) {
    console.error('创建流程警告规则失败:', error)
    return NextResponse.json(
      { error: error.message || '创建流程警告规则失败' },
      { status: 500 }
    )
  }
}
