import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 获取单个项目详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    const { projectId } = await params

    // 查找项目
    const project = await db.project.findUnique({
      where: { id: projectId },
      include: {
        manager: true,
        representative: true,
        projectFlows: {
          include: {
            presetFlow: true
          }
        }
      }
    })

    if (!project) {
      return NextResponse.json(
        { error: '项目不存在' },
        { status: 404 }
      )
    }

    // 权限检查：只有管理员可以查看项目详情
    if (
      session.role !== 'ADMIN' &&
      project.managerId !== session.id &&
      project.representativeId !== session.id
    ) {
      return NextResponse.json(
        { error: '无权访问此项目' },
        { status: 403 }
      )
    }

    return NextResponse.json({ project })
  } catch (error) {
    console.error('获取项目详情失败:', error)
    return NextResponse.json(
      { error: '获取项目详情失败' },
      { status: 500 }
    )
  }
}

// 更新项目
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    const { projectId } = await params
    const body = await request.json()
    const { name, startDate, endDate, flowIds } = body

    console.log('=== 更新项目 ===')
    console.log('项目ID:', projectId)
    console.log('更新数据:', { name, startDate, endDate, flowIds })

    // 查找项目
    const project = await db.project.findUnique({
      where: { id: projectId },
      include: {
        projectFlows: true
      }
    })

    if (!project) {
      return NextResponse.json(
        { error: '项目不存在' },
        { status: 404 }
      )
    }

    // 权限检查：只有管理员可以更新项目
    if (
      session.role !== 'ADMIN' &&
      project.managerId !== session.id &&
      project.representativeId !== session.id
    ) {
      return NextResponse.json(
        { error: '无权更新项目' },
        { status: 403 }
      )
    }

    // 验证必填字段
    if (!name || !startDate || !endDate) {
      return NextResponse.json(
        { error: '项目名称、开始时间和结束时间不能为空' },
        { status: 400 }
      )
    }

    // 验证日期
    if (new Date(startDate) > new Date(endDate)) {
      return NextResponse.json(
        { error: '开始时间不能晚于结束时间' },
        { status: 400 }
      )
    }

    // 更新项目基本信息
    const updatedProject = await db.project.update({
      where: { id: projectId },
      data: {
        name: name.trim(),
        startDate: new Date(startDate),
        endDate: new Date(endDate)
      },
      include: {
        manager: true,
        representative: true,
        projectFlows: {
          include: {
            presetFlow: true
          }
        }
      }
    })

    // 处理流程模板更新
    if (flowIds !== undefined && Array.isArray(flowIds)) {
      // 获取当前项目的流程ID集合
      const currentFlowIds = project.projectFlows.map(pf => pf.presetFlowId)

      // 计算需要添加和删除的流程
      const flowsToAdd = flowIds.filter(id => !currentFlowIds.includes(id))
      const flowsToRemove = currentFlowIds.filter(id => !flowIds.includes(id))

      console.log('需要添加的流程:', flowsToAdd)
      console.log('需要删除的流程:', flowsToRemove)

      // 删除不再使用的流程（级联删除相关的进度记录）
      if (flowsToRemove.length > 0) {
        await db.projectFlow.deleteMany({
          where: {
            projectId: projectId,
            presetFlowId: { in: flowsToRemove }
          }
        })
        console.log(`删除了 ${flowsToRemove.length} 个流程关联`)
      }

      // 添加新的流程
      if (flowsToAdd.length > 0) {
        for (const flowId of flowsToAdd) {
          const presetFlow = await db.presetFlow.findUnique({
            where: { id: flowId }
          })

          if (presetFlow) {
            const projectFlow = await db.projectFlow.create({
              data: {
                projectId: projectId,
                presetFlowId: flowId,
                name: presetFlow.name
              }
            })

            console.log(`项目流程创建成功: ${presetFlow.name}`)

            // 为每个子流程创建进度记录
            const subFlows = await db.subFlow.findMany({
              where: { presetFlowId: flowId }
            })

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
    }

    console.log('=== 项目更新完成 ===')

    return NextResponse.json({
      message: '项目更新成功',
      project: updatedProject
    })
  } catch (error) {
    console.error('更新项目失败:', error)
    return NextResponse.json(
      { error: '更新项目失败' },
      { status: 500 }
    )
  }
}

// 删除项目
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    // Next.js 16 中 params 是一个 Promise，需要 await
    const { projectId } = await params

    // 查找项目
    const project = await db.project.findUnique({
      where: { id: projectId }
    })

    if (!project) {
      return NextResponse.json(
        { error: '项目不存在' },
        { status: 404 }
      )
    }

    // 权限检查：只有管理员可以删除项目
    if (session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '无权删除项目' },
        { status: 403 }
      )
    }

    // 删除项目（级联删除相关数据）
    await db.project.delete({
      where: { id: projectId }
    })

    return NextResponse.json({
      message: '项目删除成功'
    })
  } catch (error) {
    console.error('删除项目失败:', error)
    return NextResponse.json(
      { error: '删除项目失败' },
      { status: 500 }
    )
  }
}
