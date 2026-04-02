import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 递归构建分支的嵌套结构
async function buildBranchTree(subFlowId: string, parentId: string | null = null): Promise<any[]> {
  const branches = await db.branchFlow.findMany({
    where: {
      subFlowId,
      parentId
    },
    orderBy: { order: 'asc' }
  })

  // 递归获取每个分支的子分支
  const branchesWithChildren = await Promise.all(
    branches.map(async (branch) => {
      const children = await buildBranchTree(subFlowId, branch.id)
      return {
        ...branch,
        children
      }
    })
  )

  return branchesWithChildren
}

// 获取所有预设流程
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    const presetFlows = await db.presetFlow.findMany({
      include: {
        subFlows: {
          orderBy: { order: 'asc' },
          include: {
            branchFlows: {
              where: { parentId: null },
              orderBy: { order: 'asc' }
            }
          }
        }
      },
      orderBy: { order: 'asc' }
    })

    // 为每个子流程的顶层分支递归构建子分支树
    const presetFlowsWithBranchTrees = await Promise.all(
      presetFlows.map(async (presetFlow) => ({
        ...presetFlow,
        subFlows: await Promise.all(
          presetFlow.subFlows.map(async (subFlow) => {
            // 获取顶层分支
            const topBranches = await db.branchFlow.findMany({
              where: {
                subFlowId: subFlow.id,
                parentId: null
              },
              orderBy: { order: 'asc' }
            })

            // 递归构建每个分支的子分支树
            const branchFlowsWithChildren = await Promise.all(
              topBranches.map(async (branch) => {
                const children = await buildBranchTree(subFlow.id, branch.id)
                return {
                  ...branch,
                  children
                }
              })
            )

            return {
              ...subFlow,
              branchFlows: branchFlowsWithChildren
            }
          })
        )
      }))
    )

    return NextResponse.json({ presetFlows: presetFlowsWithBranchTrees })
  } catch (error) {
    console.error('获取流程列表失败:', error)
    return NextResponse.json(
      { error: '获取流程列表失败' },
      { status: 500 }
    )
  }
}

// 创建预设流程
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '无权限' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name, isShow } = body

    if (!name) {
      return NextResponse.json(
        { error: '流程名称不能为空' },
        { status: 400 }
      )
    }

    // 获取当前流程数量，作为新流程的order值
    const flowCount = await db.presetFlow.count()

    const presetFlow = await db.presetFlow.create({
      data: {
        name,
        isShow: isShow ?? true,
        order: flowCount // 新流程的order值设置为当前流程数量
      }
    })

    return NextResponse.json({
      message: '流程创建成功',
      presetFlow
    })
  } catch (error) {
    console.error('创建流程失败:', error)
    return NextResponse.json(
      { error: '创建流程失败' },
      { status: 500 }
    )
  }
}
