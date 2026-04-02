import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 删除分支流程
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ flowId: string; subFlowId: string; branchFlowId: string }> }
) {
  try {
    const session = await getSession()

    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '无权限' },
        { status: 403 }
      )
    }

    const { branchFlowId } = await params

    await db.branchFlow.delete({
      where: { id: branchFlowId }
    })

    return NextResponse.json({ message: '分支流程删除成功' })
  } catch (error) {
    console.error('删除分支流程失败:', error)
    return NextResponse.json(
      { error: '删除分支流程失败' },
      { status: 500 }
    )
  }
}
