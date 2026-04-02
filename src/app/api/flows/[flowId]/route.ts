import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 获取单个预设流程详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ flowId: string }> }
) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    const { flowId } = await params

    const presetFlow = await db.presetFlow.findUnique({
      where: { id: flowId },
      include: {
        subFlows: {
          orderBy: { order: 'asc' },
          include: {
            branchFlows: {
              orderBy: { order: 'asc' }
            }
          }
        }
      }
    })

    if (!presetFlow) {
      return NextResponse.json(
        { error: '流程不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json({ presetFlow })
  } catch (error) {
    console.error('获取流程详情失败:', error)
    return NextResponse.json(
      { error: '获取流程详情失败' },
      { status: 500 }
    )
  }
}

// 更新预设流程
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ flowId: string }> }
) {
  try {
    const session = await getSession()

    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '无权限' },
        { status: 403 }
      )
    }

    const { flowId } = await params
    const body = await request.json()
    const { name, isShow, warningEnabled, order } = body

    const presetFlow = await db.presetFlow.update({
      where: { id: flowId },
      data: {
        ...(name !== undefined && { name }),
        ...(isShow !== undefined && { isShow }),
        ...(warningEnabled !== undefined && { warningEnabled }),
        ...(order !== undefined && { order })
      }
    })

    return NextResponse.json({
      message: '流程更新成功',
      presetFlow
    })
  } catch (error) {
    console.error('更新流程失败:', error)
    return NextResponse.json(
      { error: '更新流程失败' },
      { status: 500 }
    )
  }
}

// 删除预设流程
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ flowId: string }> }
) {
  try {
    const session = await getSession()

    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '无权限' },
        { status: 403 }
      )
    }

    const { flowId } = await params

    await db.presetFlow.delete({
      where: { id: flowId }
    })

    return NextResponse.json({ message: '流程删除成功' })
  } catch (error) {
    console.error('删除流程失败:', error)
    return NextResponse.json(
      { error: '删除流程失败' },
      { status: 500 }
    )
  }
}
