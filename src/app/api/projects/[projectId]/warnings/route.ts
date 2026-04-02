import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 检查项目的警告状态（针对每个项目流程单独检查）
export async function GET(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params
    // 获取项目信息
    const project = await db.project.findUnique({
      where: { id: projectId },
      include: {
        projectFlows: {
          include: {
            presetFlow: {
              include: {
                subFlows: {
                  orderBy: { order: 'asc' }
                },
                warnings: true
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

    // 计算项目周期（月数）
    const startDate = new Date(project.startDate)
    const endDate = new Date(project.endDate)
    const totalMonths = (endDate.getFullYear() - startDate.getFullYear()) * 12 +
                        (endDate.getMonth() - startDate.getMonth()) + 1

    // 获取当前日期
    const now = new Date()
    const currentMonthInProject = (now.getFullYear() - startDate.getFullYear()) * 12 +
                                   (now.getMonth() - startDate.getMonth()) + 1

    // 收集所有触发的警告（扁平化数组）
    const triggeredWarnings: string[] = []

    // 对每个项目流程检查警告
    for (const flow of project.projectFlows) {
      // 检查流程是否启用了警告功能
      if (!flow.presetFlow.warningEnabled) {
        continue
      }

      const flowName = flow.name
      const subFlows = flow.presetFlow.subFlows || []
      const warnings = flow.presetFlow.warnings.filter(w => w.isEnabled)
      const progressCount = flow.progresses.length

      // 如果没有进度，直接提示需要进度
      if (progressCount === 0) {
        for (const warning of warnings) {
          if (currentMonthInProject >= warning.month) {
            let targetName = '未知进度'
            if (warning.targetSubFlowId) {
              const targetSubFlow = subFlows.find(sf => sf.id === warning.targetSubFlowId)
              targetName = targetSubFlow?.name || '未知进度'
            } else if (warning.targetBranchFlowId) {
              // 查找分支名称
              for (const subFlow of subFlows) {
                if (subFlow.branchFlows) {
                  const findBranch = (branches: any[]): string | null => {
                    for (const branch of branches) {
                      if (branch.id === warning.targetBranchFlowId) {
                        return branch.name
                      }
                      if (branch.children) {
                        const found = findBranch(branch.children)
                        if (found) return found
                      }
                    }
                    return null
                  }
                  const name = findBranch(subFlow.branchFlows)
                  if (name) {
                    targetName = name
                    break
                  }
                }
              }
            }
            triggeredWarnings.push(`[${flowName}] 第${warning.month}个月应至少达到${targetName}`)
          }
        }
        continue
      }

      // 计算当前进度在子流程中的最大索引
      let currentMaxSubFlowIndex = -1
      let currentMaxBranchFlowId: string | null = null
      let currentMaxBranchFlowName: string | null = null

      for (const progress of flow.progresses) {
        if (progress.subFlowId) {
          const subFlowIndex = subFlows.findIndex(sf => sf.id === progress.subFlowId)
          if (subFlowIndex > currentMaxSubFlowIndex) {
            currentMaxSubFlowIndex = subFlowIndex
          }
        }
        if (progress.branchFlowId) {
          currentMaxBranchFlowId = progress.branchFlowId
          // 查找分支名称
          for (const subFlow of subFlows) {
            if (subFlow.branchFlows) {
              const findBranch = (branches: any[]): string | null => {
                for (const branch of branches) {
                  if (branch.id === progress.branchFlowId) {
                    return branch.name
                  }
                  if (branch.children) {
                    const found = findBranch(branch.children)
                    if (found) return found
                  }
                }
                return null
              }
              const name = findBranch(subFlow.branchFlows)
              if (name) {
                currentMaxBranchFlowName = name
                break
              }
            }
          }
        }
      }

      // 检查每个警告规则
      for (const warning of warnings) {
        // 如果当前月数还没到警告月份，跳过
        if (currentMonthInProject < warning.month) {
          continue
        }

        // 判断当前进度是否达到要求
        let hasReachedTarget = false

        if (warning.targetSubFlowId) {
          // 目标是子流程
          const targetIndex = subFlows.findIndex(sf => sf.id === warning.targetSubFlowId)
          if (targetIndex !== -1) {
            // 当前最大子流程索引应该大于或等于目标索引
            hasReachedTarget = currentMaxSubFlowIndex >= targetIndex
          }
        } else if (warning.targetBranchFlowId) {
          // 目标是分支流程
          // 如果当前选中的就是目标分支，或者当前选中的子流程在目标分支之后，就算达到
          if (currentMaxBranchFlowId === warning.targetBranchFlowId) {
            hasReachedTarget = true
          } else if (currentMaxSubFlowIndex >= 0) {
            // 有子流程被选中，需要检查目标分支所属的子流程
            for (const subFlow of subFlows) {
              if (subFlow.branchFlows) {
                const findBranchAndSubFlowIndex = (branches: any[]): { found: boolean; subFlowIndex: number } => {
                  for (const branch of branches) {
                    if (branch.id === warning.targetBranchFlowId) {
                      const subFlowIndex = subFlows.findIndex(sf => sf.id === subFlow.id)
                      return { found: true, subFlowIndex }
                    }
                    if (branch.children) {
                      const result = findBranchAndSubFlowIndex(branch.children)
                      if (result.found) return result
                    }
                  }
                  return { found: false, subFlowIndex: -1 }
                }
                const result = findBranchAndSubFlowIndex(subFlow.branchFlows)
                if (result.found) {
                  hasReachedTarget = currentMaxSubFlowIndex >= result.subFlowIndex
                  break
                }
              }
            }
          }
        }

        if (!hasReachedTarget) {
          let targetName = '未知进度'
          if (warning.targetSubFlowId) {
            const targetSubFlow = subFlows.find(sf => sf.id === warning.targetSubFlowId)
            targetName = targetSubFlow?.name || '未知进度'
          } else if (warning.targetBranchFlowId) {
            for (const subFlow of subFlows) {
              if (subFlow.branchFlows) {
                const findBranch = (branches: any[]): string | null => {
                  for (const branch of branches) {
                    if (branch.id === warning.targetBranchFlowId) {
                      return branch.name
                    }
                    if (branch.children) {
                      const found = findBranch(branch.children)
                      if (found) return found
                    }
                  }
                  return null
                }
                const name = findBranch(subFlow.branchFlows)
                if (name) {
                  targetName = name
                  break
                }
              }
            }
          }

          triggeredWarnings.push(`[${flowName}] 第${warning.month}个月应至少达到${targetName}`)
        }
      }
    }

    return NextResponse.json({
      warnings: triggeredWarnings,
      currentMonth: currentMonthInProject,
      totalMonths
    })
  } catch (error) {
    console.error('检查项目警告失败:', error)
    return NextResponse.json(
      { error: '检查项目警告失败' },
      { status: 500 }
    )
  }
}
