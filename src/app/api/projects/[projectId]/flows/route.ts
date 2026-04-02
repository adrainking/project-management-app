import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 获取项目的所有流程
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

    // 获取项目及其所有流程
    const project = await db.project.findUnique({
      where: { id: projectId },
      include: {
        manager: true,
        representative: true,
        projectFlows: {
          include: {
            presetFlow: {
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
            },
            progresses: {
              where: { isCurrent: true }
            }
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

    // 权限检查
    if (
      session.role !== 'ADMIN' &&
      session.id !== project.managerId &&
      session.id !== project.representativeId
    ) {
      return NextResponse.json(
        { error: '无权限访问此项目' },
        { status: 403 }
      )
    }

    return NextResponse.json(project.projectFlows)
  } catch (error) {
    console.error('获取项目流程失败:', error)
    return NextResponse.json(
      { error: '获取项目流程失败' },
      { status: 500 }
    )
  }
}
