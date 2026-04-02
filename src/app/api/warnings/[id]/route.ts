import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 更新警告规则
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { month, isEnabled, message, presetFlowId } = body

    const warning = await db.progressWarning.update({
      where: { id: id },
      data: {
        month,
        isEnabled,
        message,
        presetFlowId
      }
    })

    return NextResponse.json({ warning })
  } catch (error: any) {
    console.error('更新警告规则失败:', error)
    return NextResponse.json(
      { error: error.message || '更新警告规则失败' },
      { status: 500 }
    )
  }
}

// 删除警告规则
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await db.progressWarning.delete({
      where: { id: id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除警告规则失败:', error)
    return NextResponse.json(
      { error: '删除警告规则失败' },
      { status: 500 }
    )
  }
}
