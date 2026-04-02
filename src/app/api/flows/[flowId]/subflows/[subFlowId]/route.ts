import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 删除子流程
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ flowId: string; subFlowId: string }> }
) {
  try {
    const session = await getSession()

    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '无权限' },
        { status: 403 }
      )
    }

    const { subFlowId } = await params

    await db.subFlow.delete({
      where: { id: subFlowId }
    })

    return NextResponse.json({ message: '子流程删除成功' })
  } catch (error) {
    console.error('删除子流程失败:', error)
    return NextResponse.json(
      { error: '删除子流程失败' },
      { status: 500 }
    )
  }
}
