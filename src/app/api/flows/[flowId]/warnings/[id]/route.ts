import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 更新指定流程的警告规则
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ flowId: string; id: string }> }
) {
  try {
    const { flowId, id } = await params
    const body = await request.json()
    const { month, isEnabled, message, targetSubFlowId, targetBranchFlowId } = body

    // 确保警告属于该流程
    const existing = await db.progressWarning.findFirst({
      where: {
        id: id,
        presetFlowId: flowId
      }
    })

    if (!existing) {
      return NextResponse.json(
        { error: '警告规则不存在' },
        { status: 404 }
      )
    }

    const warning = await db.progressWarning.update({
      where: { id: id },
      data: {
        month,
        isEnabled,
        message,
        targetSubFlowId,
        targetBranchFlowId
      }
    })

    return NextResponse.json({ warning })
  } catch (error: any) {
    console.error('更新流程警告规则失败:', error)
    return NextResponse.json(
      { error: error.message || '更新流程警告规则失败' },
      { status: 500 }
    )
  }
}

// 删除指定流程的警告规则
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ flowId: string; id: string }> }
) {
  try {
    const { flowId, id } = await params

    // 确保警告属于该流程
    const existing = await db.progressWarning.findFirst({
      where: {
        id: id,
        presetFlowId: flowId
      }
    })

    if (!existing) {
      return NextResponse.json(
        { error: '警告规则不存在' },
        { status: 404 }
      )
    }

    await db.progressWarning.delete({
      where: { id: id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除流程警告规则失败:', error)
    return NextResponse.json(
      { error: '删除流程警告规则失败' },
      { status: 500 }
    )
  }
}
