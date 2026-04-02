import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 更新项目流程进度
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string; flowId: string }> }
) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    const { projectId, flowId } = await params
    const body = await request.json()
    const { selectedSubFlowId, selectedBranchFlowId, isActive, branchIdsToDeactivate } = body

    if (!selectedSubFlowId) {
      return NextResponse.json(
        { error: '请选择子流程' },
        { status: 400 }
      )
    }

    // 验证项目是否属于当前用户
    const project = await db.project.findUnique({
      where: { id: projectId }
    })

    if (!project) {
      return NextResponse.json(
        { error: '项目不存在' },
        { status: 404 }
      )
    }

    // 验证权限
    const hasPermission =
      session.role === 'ADMIN' ||
      (session.role === 'MANAGER' && project.managerId === session.id) ||
      (session.role === 'REPRESENTATIVE' && project.representativeId === session.id)

    if (!hasPermission) {
      return NextResponse.json(
        { error: '无权限' },
        { status: 403 }
      )
    }

    // 验证项目流程是否存在
    const projectFlow = await db.projectFlow.findUnique({
      where: { id: flowId }
    })

    if (!projectFlow) {
      return NextResponse.json(
        { error: '项目流程不存在' },
        { status: 404 }
      )
    }

    // 如果isActive为false，表示取消选择
    // 如果isActive为true，表示选择新的子流程或分支
    if (isActive) {
      // 选择新的子流程或分支
      if (selectedBranchFlowId) {
        // 规则7：子流程和分支互斥 - 规则2：选择分支时，自动取消子流程选择
        // 先清除所有子流程的选择
        await db.projectFlowProgress.updateMany({
          where: {
            projectFlowId: flowId,
            branchFlowId: null,  // 只重置子流程（不重置分支）
            isCurrent: true
          },
          data: {
            isCurrent: false
          }
        })
        console.log('已取消所有子流程的选择（子流程和分支互斥）')

        // 选择分支：先取消指定分支，再设置新分支
        if (branchIdsToDeactivate && branchIdsToDeactivate.length > 0) {
          await db.projectFlowProgress.updateMany({
            where: {
              projectFlowId: flowId,
              branchFlowId: { in: branchIdsToDeactivate }
            },
            data: {
              isCurrent: false
            }
          })
          console.log('已取消激活分支:', branchIdsToDeactivate)
        }
      } else {
        // 规则7：子流程和分支互斥 - 规则1：选择子流程时，自动取消所有分支选择
        // 先取消所有分支选择（子流程和分支互斥）
        const branchResult = await db.projectFlowProgress.updateMany({
          where: {
            projectFlowId: flowId,
            branchFlowId: { not: null },  // 取消所有分支
            isCurrent: true  // 只取消当前选中的分支
          },
          data: {
            isCurrent: false
          }
        })
        console.log('已取消所有分支选择（子流程和分支互斥）, 影响行数:', branchResult.count)

        // 再重置其他子流程的isCurrent状态（子流程互斥）
        const subflowResult = await db.projectFlowProgress.updateMany({
          where: {
            projectFlowId: flowId,
            branchFlowId: null,  // 只重置子流程（不重置分支）
            isCurrent: true  // 只取消当前选中的子流程
          },
          data: {
            isCurrent: false
          }
        })
        console.log('已取消其他子流程的选择（子流程互斥）, 影响行数:', subflowResult.count)
      }
    } else {
      // 取消选择：只取消指定的子流程或分支
      if (selectedBranchFlowId) {
        // 规则7：子流程和分支互斥 - 取消分支时，也清除子流程选择
        // 先清除所有子流程的选择
        await db.projectFlowProgress.updateMany({
          where: {
            projectFlowId: flowId,
            branchFlowId: null,  // 只重置子流程（不重置分支）
            isCurrent: true
          },
          data: {
            isCurrent: false
          }
        })
        console.log('已取消所有子流程的选择（子流程和分支互斥）')

        // 取消分支选择
        await db.projectFlowProgress.updateMany({
          where: {
            projectFlowId: flowId,
            branchFlowId: selectedBranchFlowId
          },
          data: {
            isCurrent: false
          }
        })
      } else {
        // 取消子流程选择：只取消子流程记录本身，不取消分支记录
        await db.projectFlowProgress.updateMany({
          where: {
            projectFlowId: flowId,
            subFlowId: selectedSubFlowId,
            branchFlowId: null  // 确保只取消子流程记录，不取消分支记录
          },
          data: {
            isCurrent: false
          }
        })
        console.log('已取消该子流程的选择')
      }

      // 如果指定了需要取消激活的分支，则取消这些分支
      if (branchIdsToDeactivate && branchIdsToDeactivate.length > 0) {
        await db.projectFlowProgress.updateMany({
          where: {
            projectFlowId: flowId,
            branchFlowId: { in: branchIdsToDeactivate }
          },
          data: {
            isCurrent: false
          }
        })
        console.log('已取消激活分支:', branchIdsToDeactivate)
      }
    }

    // 只有在激活（选择）时才创建或更新进度记录
    if (isActive) {
      console.log('=== 开始查找或创建进度记录 ===')
      console.log('查找条件:', { projectFlowId: flowId, subFlowId: selectedSubFlowId, branchFlowId: selectedBranchFlowId || null })
      
      // 查找或创建进度记录
      let progress = await db.projectFlowProgress.findFirst({
        where: {
          projectFlowId: flowId,
          subFlowId: selectedSubFlowId,
          branchFlowId: selectedBranchFlowId || null
        }
      })

      console.log('查找结果:', progress ? `找到记录 ID: ${progress.id}, isCurrent: ${progress.isCurrent}` : '未找到记录')

      if (progress) {
        // 更新现有进度记录
        progress = await db.projectFlowProgress.update({
          where: { id: progress.id },
          data: { isCurrent: true }
        })
        console.log('已更新进度记录 ID:', progress.id, 'isCurrent:', progress.isCurrent)
      } else {
        // 创建新的进度记录
        progress = await db.projectFlowProgress.create({
          data: {
            projectFlowId: flowId,
            subFlowId: selectedSubFlowId,
            branchFlowId: selectedBranchFlowId || null,
            isCurrent: true
          }
        })
        console.log('已创建新进度记录 ID:', progress.id)
      }
    }

    // 返回成功响应
    return NextResponse.json({
      message: '进度更新成功'
    })
  } catch (error) {
    console.error('更新进度失败:', error)
    return NextResponse.json(
      { error: '更新进度失败' },
      { status: 500 }
    )
  }
}
