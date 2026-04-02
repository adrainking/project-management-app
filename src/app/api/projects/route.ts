import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 递归构建分支树
async function buildBranchTree(subFlowId: string, parentId: string | null = null): Promise<any[]> {
  const branches = await db.branchFlow.findMany({
    where: {
      subFlowId,
      parentId
    },
    orderBy: { order: 'asc' }
  })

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

// 为子流程添加完整分支树
async function enrichSubFlowWithBranches(subFlow: any): Promise<any> {
  const topBranches = await db.branchFlow.findMany({
    where: {
      subFlowId: subFlow.id,
      parentId: null
    },
    orderBy: { order: 'asc' }
  })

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
}

// 获取项目列表（根据用户角色过滤）
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    console.log('=== 获取项目列表 ===')
    console.log('用户信息:', { id: session.id, role: session.role })

    let projects
    const includeData = {
      manager: true,
      representative: true,
      projectFlows: {
        include: {
          presetFlow: {
            include: {
              subFlows: {
                include: {
                  branchFlows: true
                },
                orderBy: { order: 'asc' }
              }
            }
          },
          progresses: {
            include: {
              subFlow: true
            },
            orderBy: { createdAt: 'asc' }
          }
        }
      }
    } as any

    // 根据角色过滤项目
    if (session.role === 'ADMIN') {
      projects = await db.project.findMany({
        include: includeData,
        orderBy: { createdAt: 'desc' }
      })
    } else if (session.role === 'MANAGER') {
      projects = await db.project.findMany({
        where: { managerId: session.id },
        include: includeData,
        orderBy: { createdAt: 'desc' }
      })
    } else {
      projects = await db.project.findMany({
        where: { representativeId: session.id },
        include: includeData,
        orderBy: { createdAt: 'desc' }
      })
    }

    console.log(`找到 ${projects.length} 个项目`)

    // 为每个项目构建完整的分支树结构
    const enrichedProjects = await Promise.all(
      projects.map(async (project) => ({
        ...project,
        projectFlows: await Promise.all(
          project.projectFlows.map(async (projectFlow) => ({
            ...projectFlow,
            presetFlow: projectFlow.presetFlow ? {
              ...projectFlow.presetFlow,
              subFlows: await Promise.all(
                projectFlow.presetFlow.subFlows.map(enrichSubFlowWithBranches)
              )
            } : null
          }))
        )
      }))
    )

    return NextResponse.json({ projects: enrichedProjects })
  } catch (error) {
    console.error('获取项目列表失败:', error)
    return NextResponse.json(
      { error: '获取项目列表失败' },
      { status: 500 }
    )
  }
}

// 创建项目
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    console.log('=== 创建项目 ===')
    const body = await request.json()
    const { name, managerId, representativeId, startDate, endDate, flowIds } = body
    console.log('创建项目数据:', { name, managerId, representativeId, startDate, endDate, flowIds })

    if (!name || !managerId || !representativeId || !startDate || !endDate) {
      return NextResponse.json(
        { error: '项目名称、负责人、代表、开始时间和结束时间不能为空' },
        { status: 400 }
      )
    }

    // 验证用户角色
    const manager = await db.user.findUnique({ where: { id: managerId } })
    const representative = await db.user.findUnique({ where: { id: representativeId } })

    if (!manager || manager.role !== 'MANAGER') {
      return NextResponse.json(
        { error: '负责人必须选择负责人角色' },
        { status: 400 }
      )
    }

    if (!representative || representative.role !== 'REPRESENTATIVE') {
      return NextResponse.json(
        { error: '代表必须选择代表角色' },
        { status: 400 }
      )
    }

    // 创建项目
    const project = await db.project.create({
      data: {
        name,
        managerId,
        representativeId,
        startDate: new Date(startDate),
        endDate: new Date(endDate)
      }
    })

    console.log('项目创建成功，ID:', project.id)

    // 如果选择了流程模板，创建项目流程
    if (flowIds && Array.isArray(flowIds) && flowIds.length > 0) {
      console.log(`创建 ${flowIds.length} 个流程关联`)
      for (const flowId of flowIds) {
        const presetFlow = await db.presetFlow.findUnique({
          where: { id: flowId }
        })

        if (presetFlow) {
          const projectFlow = await db.projectFlow.create({
            data: {
              projectId: project.id,
              presetFlowId: flowId,
              name: presetFlow.name
            }
          })

          console.log(`项目流程创建成功: ${presetFlow.name}`)

          // 为每个子流程创建进度记录
          const subFlows = await db.subFlow.findMany({
            where: { presetFlowId: flowId }
          })

          console.log(`子流程数量: ${subFlows.length}`)

          for (const subFlow of subFlows) {
            await db.projectFlowProgress.create({
              data: {
                projectFlowId: projectFlow.id,
                subFlowId: subFlow.id,
                isCurrent: false
              }
            })
          }
          console.log(`创建了 ${subFlows.length} 个进度记录`)
        }
      }
    }

    // 获取完整的项目数据
    const fullProject = await db.project.findUnique({
      where: { id: project.id },
      include: {
        manager: true,
        representative: true,
        projectFlows: {
          include: {
            presetFlow: true,
            progresses: {
              include: {
                subFlow: true
              }
            }
          }
        }
      }
    })

    console.log('=== 项目创建完成 ===')

    return NextResponse.json({
      message: '项目创建成功',
      project: fullProject
    })
  } catch (error) {
    console.error('创建项目失败:', error)
    return NextResponse.json(
      { error: '创建项目失败' },
      { status: 500 }
    )
  }
}
