import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 获取流程的所有子流程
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

    const subFlows = await db.subFlow.findMany({
      where: { presetFlowId: flowId },
      orderBy: { order: 'asc' },
      include: {
        branchFlows: {
          orderBy: { order: 'asc' }
        }
      }
    })

    return NextResponse.json({ subFlows })
  } catch (error) {
    console.error('获取子流程列表失败:', error)
    return NextResponse.json(
      { error: '获取子流程列表失败' },
      { status: 500 }
    )
  }
}

// 创建子流程
export async function POST(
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
    const { name } = body

    if (!name) {
      return NextResponse.json(
        { error: '子流程名称不能为空' },
        { status: 400 }
      )
    }

    // 获取当前最大排序值
    const maxOrder = await db.subFlow.findFirst({
      where: { presetFlowId: flowId },
      orderBy: { order: 'desc' }
    })

    const subFlow = await db.subFlow.create({
      data: {
        name,
        presetFlowId: flowId,
        order: (maxOrder?.order ?? 0) + 1
      }
    })

    return NextResponse.json({
      message: '子流程创建成功',
      subFlow
    })
  } catch (error) {
    console.error('创建子流程失败:', error)
    return NextResponse.json(
      { error: '创建子流程失败' },
      { status: 500 }
    )
  }
}
