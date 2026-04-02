import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 获取子流程的所有分支流程（包括嵌套）
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ flowId: string; subFlowId: string }> }
) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    const { subFlowId } = await params

    // 获取顶层分支流程（没有父级的）
    const topLevelBranchFlows = await db.branchFlow.findMany({
      where: {
        subFlowId,
        parentId: null
      },
      orderBy: { order: 'asc' }
    })

    // 递归获取每个分支的子分支
    const branchFlowsWithChildren = await Promise.all(
      topLevelBranchFlows.map(async (branch) => {
        return await getBranchWithChildren(branch.id)
      })
    )

    return NextResponse.json({ branchFlows: branchFlowsWithChildren })
  } catch (error) {
    console.error('获取分支流程列表失败:', error)
    return NextResponse.json(
      { error: '获取分支流程列表失败' },
      { status: 500 }
    )
  }
}

// 递归获取分支及其子分支
async function getBranchWithChildren(branchId: string): Promise<any> {
  const branch = await db.branchFlow.findUnique({
    where: { id: branchId }
  })

  if (!branch) {
    return null
  }

  // 获取该分支的子分支
  const children = await db.branchFlow.findMany({
    where: { parentId: branchId },
    orderBy: { order: 'asc' }
  })

  // 递归处理子分支
  const childrenWithNested = await Promise.all(
    children.map(async (child) => {
      return await getBranchWithChildren(child.id)
    })
  )

  return {
    ...branch,
    children: childrenWithNested.filter(Boolean)
  }
}

// 创建分支流程
export async function POST(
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
    const body = await request.json()
    const { name, parentId } = body

    if (!name) {
      return NextResponse.json(
        { error: '分支流程名称不能为空' },
        { status: 400 }
      )
    }

    // 如果指定了 parentId，验证父分支是否存在
    if (parentId) {
      const parentBranch = await db.branchFlow.findUnique({
        where: { id: parentId }
      })

      if (!parentBranch) {
        return NextResponse.json(
          { error: '父分支不存在' },
          { status: 400 }
        )
      }

      // 验证父分支是否属于同一个子流程
      if (parentBranch.subFlowId !== subFlowId) {
        return NextResponse.json(
          { error: '父分支不属于当前子流程' },
          { status: 400 }
        )
      }
    }

    // 获取同级分支的最大排序值
    const maxOrder = await db.branchFlow.findFirst({
      where: parentId
        ? { subFlowId, parentId }
        : { subFlowId, parentId: null },
      orderBy: { order: 'desc' }
    })

    const branchFlow = await db.branchFlow.create({
      data: {
        name,
        subFlowId,
        parentId,
        order: (maxOrder?.order ?? 0) + 1
      }
    })

    return NextResponse.json({
      message: '分支流程创建成功',
      branchFlow
    })
  } catch (error) {
    console.error('创建分支流程失败:', error)
    return NextResponse.json(
      { error: '创建分支流程失败' },
      { status: 500 }
    )
  }
}
