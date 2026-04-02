import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// 获取展示数据（流程进度统计）
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      )
    }

    // 根据角色过滤项目流程
    const projectFlowWhereCondition = session.role === 'ADMIN'
      ? {} // 管理员看所有项目
      : session.role === 'MANAGER'
        ? { project: { managerId: session.id } } // 负责人看自己负责的项目
        : { project: { representativeId: session.id } } // 代表看自己的项目

    // 获取所有标记为展示的流程
    const presetFlows = await db.presetFlow.findMany({
      where: { isShow: true },
      include: {
        subFlows: {
          orderBy: { order: 'asc' },
          include: {
            branchFlows: {
              orderBy: { order: 'asc' }
            }
          }
        },
        projectFlows: {
          where: projectFlowWhereCondition,
          include: {
            project: {
              include: {
                manager: true,
                representative: true
              }
            },
            progresses: {
              where: { isCurrent: true },
              include: {
                subFlow: true
              }
            }
          }
        }
      },
      orderBy: { order: 'asc' }
    })

    // 整理统计数据
    const displayData = presetFlows
      .filter(presetFlow => presetFlow.projectFlows && presetFlow.projectFlows.length > 0)
      .map(presetFlow => {
      // 将扁平的 branchFlows 转换为树形结构
      const buildTree = (branches: any[], parentId: string | null = null): any[] => {
        if (!branches || branches.length === 0) return []
        return branches
          .filter(branch => branch.parentId === parentId)
          .map(branch => ({
            id: branch.id,
            name: branch.name,
            order: branch.order,
            parentId: branch.parentId,
            children: buildTree(branches, branch.id),
            projectCount: 0, // 将在下面填充
            projects: [] // 将在下面填充
          }))
      }

      // 统计每个分支的项目数量（不考虑层级关系，只统计当前分支上选择的项目）
      const countProjectsForBranch = (branchTree: any[], progressData: any[]) => {
        if (!branchTree || branchTree.length === 0) {
          console.log('countProjectsForBranch: branchTree 为空，跳过')
          return
        }

        console.log(`\n=== countProjectsForBranch 开始 ===`)
        console.log(`branchTree 长度: ${branchTree.length}`)
        console.log(`progressData 长度: ${progressData.length}`)

        branchTree.forEach((branch, index) => {
          console.log(`\n[${index + 1}] 处理分支: ${branch.name} (ID: ${branch.id})`)
          console.log(`progressData 中包含的 branchFlowId:`, progressData.map(p => p.branchFlowId))

          // 查找在这个分支上的项目（progressData 已经包含了 project 信息）
          const projects = progressData
            .filter(p => p.branchFlowId === branch.id)
            .map(p => ({
              projectId: p.projectId,
              projectName: p.projectName,
              manager: p.manager ? {
                id: p.manager.id,
                username: p.manager.username
              } : null,
              representative: p.representative ? {
                id: p.representative.id,
                username: p.representative.username
              } : null,
              startDate: p.startDate,
              endDate: p.endDate
            }))

          console.log(`找到 ${projects.length} 个项目`)

          // 确保总是赋值 projects，即使为空数组
          branch.projectCount = projects.length
          branch.projects = projects || []

          console.log(`设置 branch.projectCount = ${branch.projectCount}`)
          console.log(`设置 branch.projects =`, branch.projects)

          // 递归统计子分支（不累加子分支的项目数）
          if (branch.children && branch.children.length > 0) {
            console.log(`分支 ${branch.name} 有 ${branch.children.length} 个子分支，开始递归`)
            countProjectsForBranch(branch.children, progressData)
            console.log(`递归返回，再次检查 ${branch.name} 的数据:`, {
              projectCount: branch.projectCount,
              projects: branch.projects,
              projectsLength: branch.projects?.length
            })
          }

          // 验证递归后的数据
          console.log(`\n分支 ${branch.name} 最终状态:`, {
            projectCount: branch.projectCount,
            projectsLength: branch.projects?.length,
            hasProjects: branch.projects && branch.projects.length > 0,
            hasChildren: !!branch.children,
            childrenProjectCount: branch.children?.map(c => ({
              name: c.name,
              projectCount: c.projectCount,
              projects: c.projects
            }))
          })
        })

        console.log(`\n=== countProjectsForBranch 完成 ===\n`)
      }

      // 统计每个节点的项目数量（子流程和分支）
      const nodeStats = presetFlow.subFlows.map(subFlow => {
        console.log(`\n=== 开始处理子流程: ${subFlow.name} (ID: ${subFlow.id}) ===`)

        // 构建分支树
        const branchTree = buildTree(subFlow.branchFlows || [])
        console.log(`构建的分支树结构:`, JSON.stringify(branchTree, null, 2))

        // 统计子流程的项目（没有选择分支的项目）
        const subFlowProjects = presetFlow.projectFlows
          .filter(pf => pf.project && pf.progresses && pf.progresses.some(p => p.subFlowId === subFlow.id && !p.branchFlowId))
          .map(pf => ({
            projectId: pf.project.id,
            projectName: pf.project.name,
            manager: pf.project.manager ? {
              id: pf.project.manager.id,
              username: pf.project.manager.username
            } : null,
            representative: pf.project.representative ? {
              id: pf.project.representative.id,
              username: pf.project.representative.username
            } : null,
            startDate: pf.project.startDate,
            endDate: pf.project.endDate
          }))

        console.log(`子流程项目:`, subFlowProjects)

        // 统计所有分支的项目（构建包含项目信息的数组）
        const allBranchProgresses = presetFlow.projectFlows
          .filter(pf => pf.project && pf.progresses)
          .flatMap(pf =>
            pf.progresses
              .filter(p => p.subFlowId === subFlow.id && p.branchFlowId)
              .map(p => ({
                branchFlowId: p.branchFlowId,
                projectId: pf.project.id,
                projectName: pf.project.name,
                manager: pf.project.manager ? {
                  id: pf.project.manager.id,
                  username: pf.project.manager.username
                } : null,
                representative: pf.project.representative ? {
                  id: pf.project.representative.id,
                  username: pf.project.representative.username
                } : null,
                startDate: pf.project.startDate,
                endDate: pf.project.endDate
              }))
          )

        console.log(`子流程 ${subFlow.name} (ID: ${subFlow.id}) 的分支进度数据:`, allBranchProgresses)

        // 填充分支树的项目数据
        countProjectsForBranch(branchTree, allBranchProgresses)

        // 打印填充后的分支树
        console.log(`填充后的分支树 (子流程: ${subFlow.name}):`, JSON.stringify(branchTree, (key, value) => {
          // 只保留必要的字段，避免循环引用
          if (key === 'projects' && value) {
            return value.map((p: any) => ({
              projectId: p.projectId,
              projectName: p.projectName
            }))
          }
          if (key === 'manager' || key === 'representative') {
            return { id: value?.id, username: value?.username }
          }
          return value
        }, 2))

        // 计算总项目数（子流程项目 + 分支项目）
        const totalBranchProjects = branchTree.reduce((sum: number, branch: any) => sum + branch.projectCount, 0)

        const nodeStat = {
          subFlowId: subFlow.id,
          subFlowName: subFlow.name,
          branchTree,
          subFlowProjects: subFlowProjects || [],
          projectCount: (subFlowProjects?.length || 0) + totalBranchProjects
        }

        console.log(`子流程 ${subFlow.name} 最终统计:`, {
          subFlowProjectsCount: nodeStat.subFlowProjects.length,
          totalBranchProjects,
          projectCount: nodeStat.projectCount
        })

        return nodeStat
      })

      const result = {
        flowId: presetFlow.id,
        flowName: presetFlow.name,
        subFlows: presetFlow.subFlows,
        nodeStats
      }

      // 打印最终返回的数据，用于调试
      console.log(`\n=== 流程 ${presetFlow.name} 最终返回数据 ===`)
      result.nodeStats.forEach((node: any) => {
        console.log(`\n子流程: ${node.subFlowName}`)
        const printBranchTree = (branches: any[], level = 0) => {
          branches.forEach((branch: any) => {
            console.log('  '.repeat(level) + `分支: ${branch.name}`, {
              id: branch.id,
              projectCount: branch.projectCount,
              projects: branch.projects,
              projectsLength: branch.projects?.length,
              hasProjects: branch.projects && branch.projects.length > 0
            })
            if (branch.children) {
              printBranchTree(branch.children, level + 1)
            }
          })
        }
        printBranchTree(node.branchTree)
      })

      // 序列化并打印
      const serializedResult = JSON.stringify(result, null, 2)
      console.log(`\n=== 序列化后的数据 ===`)
      console.log('result JSON length:', serializedResult.length)
      console.log('result JSON (first 500 chars):', serializedResult.substring(0, 500))

      // 反序列化验证
      const deserializedResult = JSON.parse(serializedResult)
      console.log('\n=== 反序列化验证 ===')
      deserializedResult.nodeStats.forEach((node: any) => {
        console.log(`\n子流程: ${node.subFlowName}`)
        const printBranchTree2 = (branches: any[], level = 0) => {
          branches.forEach((branch: any) => {
            console.log('  '.repeat(level) + `分支: ${branch.name}`, {
              id: branch.id,
              projectCount: branch.projectCount,
              projects: branch.projects,
              projectsLength: branch.projects?.length,
              hasProjects: branch.projects && branch.projects.length > 0
            })
            if (branch.children) {
              printBranchTree2(branch.children, level + 1)
            }
          })
        }
        printBranchTree2(node.branchTree)
      })

      return result
    })

    console.log('\n=== 完整 displayData 结构 ===')
    const serializedDisplayData = JSON.stringify(displayData, null, 2)
    console.log('displayData JSON length:', serializedDisplayData.length)
    console.log('displayData JSON (first 500 chars):', serializedDisplayData.substring(0, 500))

    return NextResponse.json({ displayData })
  } catch (error) {
    console.error('获取展示数据失败:', error)
    return NextResponse.json(
      { error: '获取展示数据失败' },
      { status: 500 }
    )
  }
}

