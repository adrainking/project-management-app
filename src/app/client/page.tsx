'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'
import {
  LayoutDashboard,
  FolderKanban,
  BarChart3,
  User,
  LogOut,
  Settings,
  Plus,
  Eye,
  ChevronRight,
  ChevronDown,
  Calendar,
  Users,
  X,
  ArrowLeft,
  Download,
  Trash2,
  AlertTriangle
} from 'lucide-react'

// Fixed: Project flow display page with correct API params handling - 2024

interface User {
  id: string
  username: string
  role: 'REPRESENTATIVE' | 'MANAGER' | 'ADMIN'
}

interface BranchFlow {
  id: string
  name: string
  order: number
  children?: BranchFlow[]  // 支持嵌套子分支
}

interface SubFlow {
  id: string
  name: string
  order: number
  branchFlows: BranchFlow[]
}

interface PresetFlow {
  id: string
  name: string
  isShow: boolean
  subFlows: SubFlow[]
}

interface Progress {
  id: string
  subFlowId: string
  branchFlowId: string | null
  isCurrent: boolean
  subFlow: SubFlow
}

interface ProjectFlow {
  id: string
  projectId: string
  presetFlowId: string
  name: string
  presetFlow: PresetFlow
  progresses: Progress[]
}

interface Project {
  id: string
  name: string
  managerId: string
  representativeId: string
  startDate: string
  endDate: string
  manager?: User
  representative?: User
  projectFlows?: ProjectFlow[]
}

export default function ClientPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [activeTab, setActiveTab] = useState('projects')
  const [showProfileDialog, setShowProfileDialog] = useState(false)
  const [projects, setProjects] = useState<Project[]>([])
  const [presetFlows, setPresetFlows] = useState<PresetFlow[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    checkAuth()
    loadProjects()
    loadPresetFlows()
  }, [])

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/me')
      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
      } else {
        router.push('/')
      }
    } catch (error) {
      router.push('/')
    }
  }

  const loadProjects = async () => {
    try {
      const response = await fetch('/api/projects')
      if (response.ok) {
        const data = await response.json()
        console.log('加载到的项目数据:', data.projects)
        console.log('项目数量:', data.projects.length)
        setProjects(data.projects)
      } else {
        console.error('加载项目失败:', response.status)
        toast.error('加载项目列表失败')
      }
    } catch (error) {
      console.error('加载项目错误:', error)
      toast.error('加载项目列表失败')
    } finally {
      setIsLoading(false)
    }
  }

  const loadPresetFlows = async () => {
    try {
      const response = await fetch('/api/flows')
      if (response.ok) {
        const data = await response.json()
        setPresetFlows(data.presetFlows)
      }
    } catch (error) {
      toast.error('加载流程列表失败')
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      toast.success('退出登录成功')
      router.push('/')
    } catch (error) {
      toast.error('退出登录失败')
    }
  }

  const handleDownloadPackage = async () => {
    try {
      toast.loading('正在打包项目，请稍候...', { id: 'download-package' })

      const response = await fetch('/api/download/package')

      if (!response.ok) {
        throw new Error('下载失败')
      }

      // 获取文件名
      const contentDisposition = response.headers.get('Content-Disposition')
      const fileNameMatch = contentDisposition && contentDisposition.match(/filename="(.+)"/)
      const fileName = fileNameMatch ? fileNameMatch[1] : 'project-flow-manager.zip'

      // 创建下载链接
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()

      // 清理
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success('下载成功！请查看"部署指南.md"了解如何部署', { id: 'download-package' })
    } catch (error) {
      console.error('下载失败:', error)
      toast.error('下载失败，请重试', { id: 'download-package' })
    }
  }

  const getRoleText = (role: string) => {
    switch (role) {
      case 'REPRESENTATIVE':
        return '代表'
      case 'MANAGER':
        return '负责人'
      case 'ADMIN':
        return '管理员'
      default:
        return role
    }
  }

  const getInitials = (username: string) => {
    return username.slice(0, 2).toUpperCase()
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* 顶部导航栏 */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto max-w-7xl flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6" />
            <h1 className="text-xl font-bold">项目流程管理</h1>
          </div>

          <div className="flex items-center gap-4">
            {user?.role === 'ADMIN' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => router.push('/admin')}
                  className="hidden sm:flex"
                >
                  管理后台
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadPackage}
                  className="hidden sm:flex gap-2"
                >
                  <Download className="h-4 w-4" />
                  下载项目包
                </Button>
              </>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar>
                    <AvatarFallback>
                      {user ? getInitials(user.username) : 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user?.username}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {getRoleText(user?.role || '')}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setShowProfileDialog(true)}>
                  <User className="mr-2 h-4 w-4" />
                  个人中心
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  退出登录
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="container mx-auto max-w-7xl flex-1 px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 lg:w-auto lg:inline-grid">
            <TabsTrigger value="projects" className="gap-2">
              <FolderKanban className="h-4 w-4" />
              项目管理
            </TabsTrigger>
            <TabsTrigger value="display" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              流程展示
            </TabsTrigger>
          </TabsList>

          {/* 项目管理标签页 */}
          <TabsContent value="projects" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">项目管理</h2>
                <p className="text-muted-foreground">
                  创建和管理您的项目流程
                </p>
              </div>
              <CreateProjectDialog
                presetFlows={presetFlows}
                onSuccess={() => {
                  loadProjects()
                }}
                user={user}
              />
            </div>

            {isLoading ? (
              <div className="flex justify-center py-12">
                <div className="text-muted-foreground">加载中...</div>
              </div>
            ) : projects.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FolderKanban className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">暂无项目</p>
                  <p className="text-sm text-muted-foreground mt-2">点击上方按钮创建第一个项目</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {projects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    onUpdate={loadProjects}
                    user={user}
                    presetFlows={presetFlows}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* 流程展示标签页 */}
          <TabsContent value="display" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">流程展示</h2>
              <p className="text-muted-foreground">
                查看所有指定展示的流程进度统计
              </p>
            </div>

            <FlowDisplay />
          </TabsContent>
        </Tabs>
      </main>

      {/* 个人中心对话框 */}
      <ProfileDialog
        open={showProfileDialog}
        onOpenChange={setShowProfileDialog}
        user={user}
      />
    </div>
  )
}

// 项目卡片组件
function ProjectCard({ project, onUpdate, user, presetFlows }: { project: Project; onUpdate: () => void; user: User | null; presetFlows: PresetFlow[] }) {
  const [expanded, setExpanded] = useState(false)
  const [warnings, setWarnings] = useState<string[]>([])

  const loadWarnings = useCallback(async () => {
    try {
      const response = await fetch(`/api/projects/${project.id}/warnings`)
      if (response.ok) {
        const data = await response.json()
        setWarnings(data.warnings || [])
      }
    } catch (error) {
      console.error('加载警告失败:', error)
    }
  }, [project.id])

  // 组件挂载时就加载警告，这样可以在未展开时显示警告徽标
  useEffect(() => {
    loadWarnings()
  }, [loadWarnings])

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (expanded) {
      loadWarnings()
    }
  }, [expanded, loadWarnings])

  const handleDelete = async () => {
    if (!confirm('确定要删除此项目吗？此操作不可恢复。')) return

    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('项目删除成功')
        onUpdate()
      } else {
        const data = await response.json()
        toast.error(data.error || '删除失败')
      }
    } catch (error) {
      toast.error('删除失败')
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3 flex-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">{project.name}</CardTitle>
                {/* 警告徽标 */}
                {warnings.length > 0 && (
                  <Badge variant="destructive" className="flex items-center gap-1 text-xs">
                    <AlertTriangle className="h-3 w-3" />
                    {warnings.length} 个警告
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <Badge variant="outline" className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {project.manager?.username || '未知'}
                </Badge>
                <Badge variant="secondary" className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {project.representative?.username || '未知'}
                </Badge>
                <Badge variant="outline" className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(project.startDate).toLocaleDateString('zh-CN')} - {new Date(project.endDate).toLocaleDateString('zh-CN')}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {(user?.role === 'ADMIN' || user?.id === project.managerId || user?.id === project.representativeId) && (
              <EditProjectDialog
                project={project}
                presetFlows={presetFlows}
                onSuccess={onUpdate}
              />
            )}
            {user?.role === 'ADMIN' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDelete}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      {expanded && project.projectFlows && (
        <CardContent className="space-y-4">
          {/* 警告提示 */}
          {warnings.length > 0 && (
            <div className="space-y-2">
              {warnings.map((warning, index) => (
                <div key={index} className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-800 dark:text-amber-200">{warning}</p>
                </div>
              ))}
            </div>
          )}

          <ScrollArea className="max-h-[600px]">
            <div className="space-y-4 pb-8">
              {project.projectFlows.map((flow) => (
                <ProjectFlowSection
                  key={flow.id}
                  projectFlow={flow}
                  onUpdate={onUpdate}
                />
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      )}
    </Card>
  )
}

// 项目流程部分组件
function ProjectFlowSection({
  projectFlow,
  onUpdate
}: {
  projectFlow: ProjectFlow
  onUpdate: () => void
}) {
  // 当前选中的分支集合（格式：branchId -> parentBranchId，顶层分支的parentBranchId为空字符串）
  const [selectedBranchIds, setSelectedBranchIds] = useState<Map<string, string>>(new Map())
  // 当前选中的子流程ID（作为当前进度）
  const [selectedSubFlowId, setSelectedSubFlowId] = useState<string | null>(null)
  const [expandedBranches, setExpandedBranches] = useState<Set<string>>(new Set())
  const [expandedSubFlows, setExpandedSubFlows] = useState<Set<string>>(new Set())
  const [isUpdating, setIsUpdating] = useState(false)
  const [showFlowDialog, setShowFlowDialog] = useState(false)

  // 辅助函数：查找分支所属的子流程ID
  function findBranchSubFlowId(branchId: string): string | null {
    for (const sf of projectFlow.presetFlow?.subFlows || []) {
      if (sf.branchFlows) {
        const findInBranches = (branches: BranchFlow[]): string | null => {
          for (const branch of branches) {
            if (branch.id === branchId) {
              return sf.id
            }
            if (branch.children) {
              const found = findInBranches(branch.children)
              if (found) return found
            }
          }
          return null
        }
        const result = findInBranches(sf.branchFlows)
        if (result) return result
      }
    }
    return null
  }

  useEffect(() => {
    // 查找所有当前选中的进度
    if (!projectFlow.presetFlow?.subFlows) {
      console.warn('presetFlow.subFlows is undefined')
      return
    }

    const currentProgresses = projectFlow.progresses?.filter(p => p.isCurrent) || []
    console.log('useEffect触发 - ProjectFlow 当前进度:', currentProgresses)

    // 构建分支ID到父分支ID的映射
    const branchParentMap = new Map<string, string>()
    const buildBranchParentMap = (branches: BranchFlow[], parentBranchId: string = '') => {
      branches.forEach(branch => {
        branchParentMap.set(branch.id, parentBranchId)
        if (branch.children) {
          buildBranchParentMap(branch.children, branch.id)
        }
      })
    }
    projectFlow.presetFlow.subFlows.forEach(sf => {
      if (sf.branchFlows) {
        buildBranchParentMap(sf.branchFlows)
      }
    })

    // 从数据库中提取当前选中的分支和子流程
    const selectedBranchMap = new Map<string, string>()
    let currentSubFlow: string | null = null

    currentProgresses.forEach(progress => {
      if (progress.branchFlowId) {
        const parentBranchId = branchParentMap.get(progress.branchFlowId) || ''
        selectedBranchMap.set(progress.branchFlowId, parentBranchId)
      } else if (progress.subFlowId) {
        currentSubFlow = progress.subFlowId
      }
    })

    console.log('即将设置selectedBranchIds:', Array.from(selectedBranchMap.entries()))
    console.log('即将设置selectedSubFlowId:', currentSubFlow)
    setSelectedBranchIds(selectedBranchMap)
    setSelectedSubFlowId(currentSubFlow)

    // 初始化：默认展开有分支的子流程，折叠没有分支和项目的子流程
    const initialExpandedBranches = new Set<string>()
    const initialExpandedSubFlows = new Set<string>()

    // 只展开有分支的子流程
    projectFlow.presetFlow.subFlows.forEach(sf => {
      if (sf.branchFlows && sf.branchFlows.length > 0) {
        initialExpandedSubFlows.add(sf.id)

        // 只展开有子分支的分支（折叠没有项目的叶子节点）
        const expandAllBranches = (branches: BranchFlow[]) => {
          branches.forEach(branch => {
            // 只有当分支有子分支时才展开
            if (branch.children && branch.children.length > 0) {
              initialExpandedBranches.add(branch.id)
              expandAllBranches(branch.children)
            }
            // 叶子节点（没有子分支）不展开
          })
        }
        expandAllBranches(sf.branchFlows)
      }
      // 没有分支的子流程不展开
    })

    setExpandedBranches(initialExpandedBranches)
    setExpandedSubFlows(initialExpandedSubFlows)
  }, [projectFlow.progresses])

  // 辅助函数：根据分支ID获取父分支ID
  function getParentBranchId(targetId: string, branches: BranchFlow[]): string {
    for (const branch of branches) {
      if (branch.children && branch.children.some(child => child.id === targetId)) {
        return branch.id
      }
      if (branch.children) {
        const found = getParentBranchId(targetId, branch.children)
        if (found !== '') return found
      }
    }
    return '' // 顶层分支返回空字符串
  }

  // 辅助函数：判断是否是叶子节点（没有子分支）
  function isLeafNode(branch: BranchFlow): boolean {
    return !branch.children || branch.children.length === 0
  }

  // 辅助函数：递归获取分支的所有子分支ID
  function getAllChildBranchIds(branches: BranchFlow[], targetId: string): string[] {
    const childIds: string[] = []
    const collect = (branchList: BranchFlow[]) => {
      branchList.forEach(b => {
        if (b.id === targetId && b.children) {
          b.children.forEach(child => {
            childIds.push(child.id)
            if (b.children) {
              childIds.push(...getAllChildBranchIds(b.children, child.id))
            }
          })
        } else if (b.children) {
          collect(b.children)
        }
      })
    }
    collect(branches)
    return childIds
  }

  // 处理分支点击（按照指定的选择逻辑）
  const handleBranchFlowClick = async (branch: BranchFlow, subFlowId: string, parentBranchId: string = '') => {
    const branchId = branch.id
    console.log('=== 点击分支 ===')
    console.log('分支:', branch.name, 'ID:', branchId, '是叶子节点:', isLeafNode(branch))
    console.log('当前选中的分支:', Array.from(selectedBranchIds.entries()))
    console.log('子流程ID:', subFlowId)
    console.log('当前选中的子流程:', selectedSubFlowId)

    // 获取当前子流程的分支树
    const subFlow = projectFlow.presetFlow?.subFlows?.find(sf => sf.id === subFlowId)
    if (!subFlow?.branchFlows) {
      console.error('无法找到子流程或分支数据')
      return
    }

    const allBranches = subFlow.branchFlows

    // 如果没有传入parentBranchId，则计算它
    const actualParentBranchId = parentBranchId || getParentBranchId(branchId, allBranches)

    console.log('父分支ID:', actualParentBranchId)

    // 复制当前选择
    const newSelectedBranchIds = new Map(selectedBranchIds)
    const isSelected = newSelectedBranchIds.has(branchId)

    if (isSelected) {
      // 已选中该分支，取消选择，同时取消所有子分支的选择
      console.log('取消选择分支:', branch.name)
      newSelectedBranchIds.delete(branchId)

      // 需要清除的分支ID列表
      const branchesToRemove: string[] = [branchId]

      // 递归删除所有子分支
      const removeChildren = (branches: BranchFlow[]) => {
        branches.forEach(child => {
          newSelectedBranchIds.delete(child.id)
          branchesToRemove.push(child.id)
          if (child.children) {
            removeChildren(child.children)
          }
        })
      }
      if (branch.children) {
        removeChildren(branch.children)
      }

      setSelectedBranchIds(newSelectedBranchIds)

      // 清除子流程选择（子流程和分支互斥）
      // 规则7：子流程和分支互斥 - 取消分支时，也清除子流程选择
      setSelectedSubFlowId(null)

      await updateProgress(subFlowId, null, false, branchesToRemove)
    } else {
      // 选择新分支
      console.log('选中分支:', branch.name)

      // 需要清除的分支ID列表
      const branchesToRemove: string[] = []

      // 1. 清除同一父分支下的其他分支选择（包括这些分支的子分支）
      // 规则3：同一父分支下的子分支只能选择一个
      // 只处理同一子流程的分支
      for (const [savedBranchId, savedParentId] of Array.from(selectedBranchIds.entries())) {
        if (savedBranchId === branchId) continue

        // 只处理同一子流程的分支
        const savedBranchSubFlowId = findBranchSubFlowId(savedBranchId)
        if (savedBranchSubFlowId !== subFlowId) continue

        // 只有当父分支ID不为空且相同时，才清除（同一父分支下的子分支只能单选）
        // 规则2：顶层分支（actualParentBranchId为空）可以多选
        // 规则6：不同父分支的子分支可以同时选择（因为它们的actualParentBranchId不同）
        if (actualParentBranchId !== '' && savedParentId === actualParentBranchId) {
          console.log('清除同一父分支下的其他分支:', savedBranchId, '父分支ID:', savedParentId)
          newSelectedBranchIds.delete(savedBranchId)
          branchesToRemove.push(savedBranchId)

          // 递归删除该分支的所有子分支
          const findAndRemoveChildren = (branches: BranchFlow[], targetBranchId: string) => {
            for (const b of branches) {
              if (b.id === targetBranchId && b.children) {
                const removeChildren = (children: BranchFlow[]) => {
                  children.forEach(child => {
                    newSelectedBranchIds.delete(child.id)
                    branchesToRemove.push(child.id)
                    if (child.children) {
                      removeChildren(child.children)
                    }
                  })
                }
                removeChildren(b.children)
                return true
              }
              if (b.children && findAndRemoveChildren(b.children, targetBranchId)) {
                return true
              }
            }
            return false
          }
          findAndRemoveChildren(allBranches, savedBranchId)
        }
      }

      // 2. 清除目标分支的所有子分支的选择
      // 规则5：向下选择（选择父分支）- 选择父分支时，自动取消其所有子分支的选择
      const removeChildren = (branches: BranchFlow[]) => {
        branches.forEach(child => {
          newSelectedBranchIds.delete(child.id)
          branchesToRemove.push(child.id)
          if (child.children) {
            removeChildren(child.children)
          }
        })
      }
      if (branch.children) {
        removeChildren(branch.children)
      }

      // 3. 清除父分支的选择（如果当前分支有父分支，需要清除父分支）
      // 向上选择：选择子分支时，自动取消其父分支的选择
      if (actualParentBranchId !== '') {
        console.log('清除父分支:', actualParentBranchId)
        newSelectedBranchIds.delete(actualParentBranchId)
        branchesToRemove.push(actualParentBranchId)
      }

      // 4. 清除子流程选择
      // 规则7：子流程和分支互斥 - 规则2：选择分支时，自动取消子流程选择
      setSelectedSubFlowId(null)

      // 5. 设置新分支选择
      newSelectedBranchIds.set(branchId, actualParentBranchId)
      setSelectedBranchIds(newSelectedBranchIds)

      await updateProgress(subFlowId, branchId, true, branchesToRemove)
    }

    console.log('更新后选中的分支:', Array.from(selectedBranchIds.entries()))
    console.log('更新后选中的子流程:', selectedSubFlowId)
  }

  // 处理子流程点击（按照指定的选择逻辑）
  // 规则1：所有子流程都可以选择（不管有没有分支）
  // 规则1：同一子流程层级只能选择一个
  // 规则1：选择新子流程时，自动取消其他所有子流程的选择
  const handleSubFlowClick = async (subFlowId: string) => {
    console.log('handleSubFlowClick调用 - subFlowId:', subFlowId)
    console.log('当前选中的子流程:', selectedSubFlowId)
    console.log('当前选中的分支:', Array.from(selectedBranchIds.entries()))

    // 检查是否已选中
    const isSelected = selectedSubFlowId === subFlowId

    if (isSelected) {
      // 点击已选中的子流程，取消选择，同时清除该子流程下的所有分支选择
      // 规则7：子流程和分支互斥 - 规则1：选择子流程时，自动取消所有分支选择
      console.log('取消子流程选择:', subFlowId, '清除该子流程下的所有分支选择')

      // 只收集该子流程下的分支ID
      const branchIdsToDeactivate: string[] = []
      for (const [branchId, _] of Array.from(selectedBranchIds.entries())) {
        const branchSubFlowId = findBranchSubFlowId(branchId)
        if (branchSubFlowId === subFlowId) {
          branchIdsToDeactivate.push(branchId)
        }
      }

      // 只清空该子流程下的分支选择
      const newSelectedBranchIds = new Map(selectedBranchIds)
      branchIdsToDeactivate.forEach(branchId => newSelectedBranchIds.delete(branchId))
      setSelectedBranchIds(newSelectedBranchIds)

      // 取消子流程选择
      setSelectedSubFlowId(null)

      await updateProgress(subFlowId, null, false, branchIdsToDeactivate)
    } else {
      // 选择新的子流程时，清除其他所有子流程和所有分支的选择
      // 规则1：选择新子流程时，自动取消其他所有子流程的选择
      // 规则7：子流程和分支互斥 - 规则1：选择子流程时，自动取消所有分支选择
      console.log('选择子流程:', subFlowId, '清除所有原有选择')

      // 收集所有需要取消激活的分支ID（所有分支）
      const branchIdsToDeactivate = Array.from(selectedBranchIds.keys())
      console.log('需要取消激活的分支:', branchIdsToDeactivate)

      // 清空所有分支选择
      setSelectedBranchIds(new Map())

      // 设置新子流程选择（清除其他子流程选择）
      setSelectedSubFlowId(subFlowId)

      await updateProgress(subFlowId, null, true, branchIdsToDeactivate)
    }

    console.log('更新后选中的子流程:', selectedSubFlowId)
    console.log('更新后选中的分支:', Array.from(selectedBranchIds.entries()))
  }

  const updateProgress = async (
    subFlowId: string,
    branchFlowId: string | null,
    isActive: boolean,
    branchIdsToDeactivate: string[] = []
  ) => {
    setIsUpdating(true)
    try {
      console.log('=== 开始更新进度 ===')
      console.log('子流程ID:', subFlowId, '分支ID:', branchFlowId, '是否激活:', isActive)
      console.log('需要取消激活的分支:', branchIdsToDeactivate)
      console.log('项目ID:', projectFlow.projectId, '流程ID:', projectFlow.id)

      const response = await fetch(
        `/api/projects/${projectFlow.projectId}/flows/${projectFlow.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            selectedSubFlowId: subFlowId,
            selectedBranchFlowId: branchFlowId,
            isActive,
            branchIdsToDeactivate
          })
        }
      )

      console.log('响应状态:', response.status, response.ok)

      if (!response.ok && isActive) {
        throw new Error('更新进度失败')
      }

      if (response.ok) {
        toast.success('进度更新成功')
        onUpdate()
      }
    } catch (error) {
      console.error('更新进度错误:', error)
      toast.error('进度更新失败')
    } finally {
      setIsUpdating(false)
    }
  }

  // 递归分支选择组件（树形结构）
  function BranchSelector({
    branches,
    subFlowId,
    parentBranchId = '',
    level = 0
  }: {
    branches: BranchFlow[]
    subFlowId: string
    parentBranchId?: string
    level?: number
  }) {
    return (
      <div className="space-y-1">
        {branches.map((branch, index) => {
          const isSelected = selectedBranchIds.has(branch.id)
          const isExpanded = expandedBranches.has(branch.id)
          const hasChildren = branch.children && branch.children.length > 0

          return (
            <div key={branch.id} className="relative">
              {/* 垂直连接线 */}
              {level > 0 && (
                <div className="absolute left-0 top-0 bottom-0 w-px bg-border" style={{ left: '12px' }} />
              )}

              {/* 当前分支项 */}
              <div className="flex items-start">
                {/* 层级缩进 + 水平连接线 */}
                {level > 0 && (
                  <div className="flex items-center" style={{ width: '24px' }}>
                    <div className="h-px w-full bg-border" />
                  </div>
                )}

                {/* 分支内容 */}
                <button
                  onClick={(e) => {
                    if (!isUpdating) {
                      handleBranchFlowClick(branch, subFlowId, parentBranchId)
                    }
                  }}
                  disabled={isUpdating}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all group ${
                    isSelected
                      ? 'border-primary bg-primary/10 shadow-md'
                      : 'border-border hover:border-primary/50 hover:bg-muted/50'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {/* 展开/折叠图标 - 只有有子分支时才显示 */}
                  {hasChildren && (
                    <span
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        setExpandedBranches(prev => {
                          const next = new Set(prev)
                          if (next.has(branch.id)) {
                            next.delete(branch.id)
                          } else {
                            next.add(branch.id)
                          }
                          return next
                        })
                      }}
                      className="flex items-center justify-center w-5 h-5 rounded hover:bg-primary/20 transition-colors cursor-pointer"
                    >
                      {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                    </span>
                  )}

                  {/* 占位符 - 没有子分支时保持对齐 */}
                  {!hasChildren && (
                    <div className="w-5 flex items-center justify-center text-muted-foreground/30">
                      <div className="w-1.5 h-1.5 rounded-full" />
                    </div>
                  )}

                  {/* 分支名称 */}
                  <div className="flex items-center gap-2">
                    <span className={`font-medium ${isSelected ? 'text-primary' : 'text-foreground'} group-hover:text-primary transition-colors`}>
                      {branch.name}
                    </span>
                    {isSelected && <Badge variant="default" className="text-xs">已选</Badge>}
                  </div>
                </button>
              </div>

              {/* 子分支容器 */}
              {isExpanded && hasChildren && (
                <div className="relative ml-6">
                  {/* 父分支的垂直连接线到子分支 */}
                  <div className="absolute left-0 top-0 bottom-0 w-px bg-border" style={{ left: '12px' }} />
                  <div className="ml-6">
                    <BranchSelector
                      branches={branch.children!}
                      subFlowId={subFlowId}
                      parentBranchId={branch.id}
                      level={level + 1}
                    />
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="border rounded-lg p-4 bg-card">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1">
          <h4 className="font-medium text-lg text-left">{projectFlow.name}</h4>

          {/* 当前进度显示 */}
          {projectFlow.presetFlow?.subFlows && projectFlow.presetFlow.subFlows.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {(() => {
                const progressItems: string[] = []

                // 添加选中的子流程
                if (selectedSubFlowId) {
                  const subFlow = projectFlow.presetFlow.subFlows.find(sf => sf.id === selectedSubFlowId)
                  if (subFlow) {
                    progressItems.push(subFlow.name)
                  }
                }

                // 添加选中的分支
                if (selectedBranchIds.size > 0) {
                  for (const [branchId] of Array.from(selectedBranchIds.entries())) {
                    for (const sf of projectFlow.presetFlow.subFlows) {
                      if (sf.branchFlows) {
                        const findBranch = (branches: BranchFlow[]): string | null => {
                          for (const branch of branches) {
                            if (branch.id === branchId) {
                              return branch.name
                            }
                            if (branch.children) {
                              const found = findBranch(branch.children)
                              if (found) return found
                            }
                          }
                          return null
                        }
                        const branchName = findBranch(sf.branchFlows)
                        if (branchName) {
                          progressItems.push(branchName)
                          break
                        }
                      }
                    }
                  }
                }

                if (progressItems.length === 0) {
                  return <Badge variant="outline" className="text-xs">未选择</Badge>
                }

                return progressItems.map((item, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {item}
                  </Badge>
                ))
              })()}
            </div>
          )}
        </div>

        <Dialog open={showFlowDialog} onOpenChange={setShowFlowDialog}>
          <DialogTrigger asChild>
            <Badge className="cursor-pointer hover:bg-primary/20 bg-primary text-primary-foreground font-medium px-3 py-1 transition-colors">
              查看与更新
            </Badge>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>{projectFlow.name}</DialogTitle>
              <DialogDescription>
                选择和更新项目流程进度
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] pr-4">
              <div className="space-y-4">
              {/* 子流程分支选择（树形结构显示） */}
              {projectFlow.presetFlow?.subFlows && projectFlow.presetFlow.subFlows.length > 0 && (
                <div className="space-y-4">
                  <Label className="text-sm font-medium text-foreground">分支选择</Label>
            {projectFlow.presetFlow.subFlows.map((subFlow) => {
              const hasBranches = subFlow.branchFlows && subFlow.branchFlows.length > 0
              const isSubFlowSelected = selectedSubFlowId === subFlow.id
              const isSubFlowExpanded = expandedSubFlows.has(subFlow.id)

              return (
                <div key={subFlow.id} className="space-y-2">
                  {/* 子流程标题（点击可选择/取消选择，点击箭头展开/折叠） */}
                  <button
                    onClick={() => {
                      console.log('点击子流程:', subFlow.name, 'ID:', subFlow.id)
                      handleSubFlowClick(subFlow.id)
                    }}
                    disabled={isUpdating}
                    className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                      isSubFlowSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50 hover:bg-muted/50'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {/* 展开/折叠图标 - 只有有分支的子流程才显示 */}
                        {hasBranches && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation()
                              // 切换子流程的展开/折叠状态
                              setExpandedSubFlows(prev => {
                                const next = new Set(prev)
                                if (next.has(subFlow.id)) {
                                  next.delete(subFlow.id)
                                } else {
                                  next.add(subFlow.id)
                                  // 展开时自动展开第一个分支
                                  if (subFlow.branchFlows?.[0]) {
                                    setExpandedBranches(prevBranches => new Set(prevBranches).add(subFlow.branchFlows[0].id))
                                  }
                                }
                                return next
                              })
                            }}
                            className="flex items-center justify-center w-5 h-5 rounded hover:bg-primary/20 transition-colors cursor-pointer"
                          >
                            {isSubFlowExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </span>
                        )}

                        {/* 占位符 - 没有分支时保持对齐 */}
                        {!hasBranches && (
                          <div className="w-5 flex items-center justify-center text-muted-foreground/30">
                            <div className="w-1.5 h-1.5 rounded-full" />
                          </div>
                        )}

                        <span className="font-medium">{subFlow.name}</span>
                        {hasBranches && (
                          <span className="text-xs text-muted-foreground">
                            ({countAllBranches(subFlow.branchFlows || [])} 个分支)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {isSubFlowSelected && (
                          <Badge variant="secondary" className="text-xs">
                            已选
                          </Badge>
                        )}
                        {isSubFlowSelected && (
                          <div
                            onClick={(e) => {
                              e.stopPropagation()
                              handleSubFlowClick(subFlow.id)
                            }}
                            className="p-1 hover:bg-primary/20 rounded transition-colors cursor-pointer"
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                e.stopPropagation()
                                handleSubFlowClick(subFlow.id)
                              }
                            }}
                          >
                            <X className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* 分支树形结构（默认折叠） */}
                  {isSubFlowExpanded && hasBranches && subFlow.branchFlows?.length ? (
                    <div className="ml-4">
                      {/* 调试：打印分支树结构 */}
                      {(() => {
                        const printTree = (branches: BranchFlow[], level = 0) => {
                          branches.forEach(branch => {
                            console.log('  '.repeat(level) + `${branch.name}`, {
                              id: branch.id,
                              children: branch.children?.length || 0,
                              childNames: branch.children?.map(c => c.name)
                            })
                            if (branch.children) {
                              printTree(branch.children, level + 1)
                            }
                          })
                        }
                        printTree(subFlow.branchFlows)
                        return null
                      })()}
                      <BranchSelector
                        branches={subFlow.branchFlows}
                        subFlowId={subFlow.id}
                      />
                    </div>
                  ) : null}
                </div>
              )
            })}
                </div>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  )
}

// 辅助函数：递归计算所有分支数量
function countAllBranches(branches: BranchFlow[]): number {
  return branches.reduce((sum, branch) => {
    return sum + 1 + (branch.children ? countAllBranches(branch.children) : 0)
  }, 0)
}

// 辅助函数：检查分支ID是否在某个子流程的分支树中
function isBranchInSubFlow(branchId: string, branches: BranchFlow[]): boolean {
  for (const branch of branches) {
    if (branch.id === branchId) return true
    if (branch.children && isBranchInSubFlow(branchId, branch.children)) {
      return true
    }
  }
  return false
}

// 辅助函数：递归查找分支索引
function findBranchIndex(branches: BranchFlow[], targetId: string): number | undefined {
  for (let i = 0; i < branches.length; i++) {
    if (branches[i].id === targetId) return i
    if (branches[i].children) {
      const found = findBranchIndex(branches[i].children!, targetId)
      if (found !== undefined) return found
    }
  }
  return undefined
}

// 辅助函数：递归查找分支
function findBranchById(branches: BranchFlow[], targetId: string): BranchFlow | undefined {
  for (let i = 0; i < branches.length; i++) {
    if (branches[i].id === targetId) return branches[i]
    if (branches[i].children) {
      const found = findBranchById(branches[i].children!, targetId)
      if (found) return found
    }
  }
  return undefined
}

// 只读分支树显示组件（用于项目流程详情）
function BranchTreeDisplay({
  branches,
  selectedBranchIds,
  level = 0
}: {
  branches: BranchFlow[]
  selectedBranchIds?: Set<string>
  level?: number
}) {
  const [expandedBranches, setExpandedBranches] = useState<Set<string>>(new Set())

  // 默认展开第一层分支，子分支保持折叠
  useEffect(() => {
    const expandFirstLevelOnly = (branches: BranchFlow[]) => {
      const expanded = new Set<string>()
      // 只展开第一层有子分支的分支
      branches.forEach(branch => {
        if (branch.children && branch.children.length > 0) {
          expanded.add(branch.id)
          // 不展开子分支
        }
      })
      setExpandedBranches(expanded)
    }
    expandFirstLevelOnly(branches)
  }, [branches])

  const toggleBranch = (branchId: string) => {
    setExpandedBranches(prev => {
      const next = new Set(prev)
      if (next.has(branchId)) {
        next.delete(branchId)
      } else {
        next.add(branchId)
      }
      return next
    })
  }

  return (
    <div className="space-y-1">
      {branches.map((branch, index) => {
        const isSelected = selectedBranchIds?.has(branch.id) || false
        const isExpanded = expandedBranches.has(branch.id)
        const hasChildren = branch.children && branch.children.length > 0

        return (
          <div key={branch.id} className="relative">
            {/* 垂直连接线 */}
            {level > 0 && (
              <div className="absolute left-0 top-0 bottom-0 w-px bg-border" style={{ left: '12px' }} />
            )}

            {/* 当前分支项 */}
            <div className="flex items-start">
              {/* 层级缩进 + 水平连接线 */}
              {level > 0 && (
                <div className="flex items-center" style={{ width: '24px' }}>
                  <div className="h-px w-full bg-border" />
                </div>
              )}

              {/* 分支内容 */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border-2">
                {/* 展开/折叠图标 - 只有有子分支时才显示 */}
                {hasChildren && (
                  <span
                    onClick={() => toggleBranch(branch.id)}
                    className="flex items-center justify-center w-5 h-5 rounded hover:bg-primary/20 transition-colors cursor-pointer"
                  >
                    {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  </span>
                )}

                {/* 占位符 - 没有子分支时保持对齐 */}
                {!hasChildren && (
                  <div className="w-5 flex items-center justify-center text-muted-foreground/30">
                    <div className="w-1.5 h-1.5 rounded-full" />
                  </div>
                )}

                {/* 分支名称 */}
                <span className={`font-medium ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                  {branch.name}
                </span>

                {/* 当前进度徽标 - 只显示选中的分支 */}
                {isSelected && (
                  <Badge variant="default" className="text-xs">
                    当前进度
                  </Badge>
                )}
              </div>
            </div>

            {/* 子分支容器 */}
            {isExpanded && hasChildren && (
              <div className="relative ml-6">
                {/* 父分支的垂直连接线到子分支 */}
                <div className="absolute left-0 top-0 bottom-0 w-px bg-border" style={{ left: '12px' }} />
                <div className="ml-6">
                  <BranchTreeDisplay
                    branches={branch.children!}
                    selectedBranchIds={selectedBranchIds}
                    level={level + 1}
                  />
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// 创建项目对话框
function CreateProjectDialog({
  presetFlows,
  onSuccess,
  user
}: {
  presetFlows: PresetFlow[]
  onSuccess: () => void
  user: User | null
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [managerId, setManagerId] = useState('')
  const [representativeId, setRepresentativeId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selectedFlowIds, setSelectedFlowIds] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const [managers, setManagers] = useState<User[]>([])
  const [representatives, setRepresentatives] = useState<User[]>([])

  useEffect(() => {
    if (open) {
      loadUsers()
      // 如果是代表，自动设置代表为当前用户
      if (user?.role === 'REPRESENTATIVE') {
        setRepresentativeId(user.id)
      }
    }
  }, [open, user])

  const loadUsers = async () => {
    try {
      const [managerRes, repRes] = await Promise.all([
        fetch('/api/users?role=MANAGER'),
        fetch('/api/users?role=REPRESENTATIVE')
      ])

      if (managerRes.ok) {
        const data = await managerRes.json()
        setManagers(data.users)
      }

      if (repRes.ok) {
        const data = await repRes.json()
        setRepresentatives(data.users)
      }
    } catch (error) {
      toast.error('加载用户列表失败')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim() || !managerId || !representativeId || !startDate || !endDate) {
      toast.error('请填写所有必填字段')
      return
    }

    if (new Date(startDate) > new Date(endDate)) {
      toast.error('开始时间不能晚于结束时间')
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          managerId,
          representativeId,
          startDate,
          endDate,
          flowIds: selectedFlowIds
        })
      })

      if (response.ok) {
        toast.success('项目创建成功')
        resetForm()
        setOpen(false)
        onSuccess()
      } else {
        const data = await response.json()
        toast.error(data.error || '创建失败')
      }
    } catch (error) {
      toast.error('创建失败')
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setName('')
    setManagerId('')
    setRepresentativeId('')
    setStartDate('')
    setEndDate('')
    setSelectedFlowIds([])
  }

  const toggleFlowSelection = (flowId: string) => {
    setSelectedFlowIds(prev =>
      prev.includes(flowId)
        ? prev.filter(id => id !== flowId)
        : [...prev, flowId]
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          创建医院
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>创建新医院</DialogTitle>
          <DialogDescription>
            填写项目信息并选择流程模板
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="project-name">医院名称 *</Label>
                <Input
                  id="project-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：ERP系统开发项目"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="manager">负责人 *</Label>
                  <Select value={managerId} onValueChange={setManagerId}>
                    <SelectTrigger id="manager">
                      <SelectValue placeholder="选择负责人" />
                    </SelectTrigger>
                    <SelectContent>
                      {managers.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.username}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* 代表字段：如果当前用户是代表，则隐藏选择框并显示当前代表 */}
                {user?.role === 'REPRESENTATIVE' ? (
                  <div className="space-y-2">
                    <Label htmlFor="representative">代表 *</Label>
                    <Input
                      id="representative"
                      value={user.username}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="representative">代表 *</Label>
                    <Select value={representativeId} onValueChange={setRepresentativeId}>
                      <SelectTrigger id="representative">
                        <SelectValue placeholder="选择代表" />
                      </SelectTrigger>
                      <SelectContent>
                        {representatives.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start-date">开始时间 *</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="end-date">结束时间 *</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>流程模板（可选）</Label>
                <div className="grid gap-2 max-h-48 overflow-y-auto border rounded-md p-3">
                  {presetFlows.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      暂无流程模板，请先在管理后台创建
                    </p>
                  ) : (
                    presetFlows.map((flow) => (
                      <div
                        key={flow.id}
                        className="flex items-center gap-2 p-2 hover:bg-muted rounded cursor-pointer"
                        onClick={() => toggleFlowSelection(flow.id)}
                      >
                        <input
                          type="checkbox"
                          checked={selectedFlowIds.includes(flow.id)}
                          onChange={() => {}}
                          className="pointer-events-none"
                        />
                        <span className="text-sm flex-1">{flow.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {flow.subFlows.length} 个子流程
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </ScrollArea>

          <div className="flex justify-end gap-2 px-6 py-4 border-t">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? '创建中...' : '创建'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// 编辑项目对话框
function EditProjectDialog({
  project,
  presetFlows,
  onSuccess
}: {
  project: Project
  presetFlows: PresetFlow[]
  onSuccess: () => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selectedFlowIds, setSelectedFlowIds] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // 当对话框打开时，初始化表单数据
  useEffect(() => {
    if (open && project) {
      setName(project.name)
      setStartDate(new Date(project.startDate).toISOString().split('T')[0])
      setEndDate(new Date(project.endDate).toISOString().split('T')[0])

      // 获取当前项目的流程ID
      if (project.projectFlows) {
        const flowIds = project.projectFlows.map(pf => pf.presetFlowId)
        setSelectedFlowIds(flowIds)
      }
    }
  }, [open, project])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim() || !startDate || !endDate) {
      toast.error('请填写所有必填字段')
      return
    }

    if (new Date(startDate) > new Date(endDate)) {
      toast.error('开始时间不能晚于结束时间')
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          startDate,
          endDate,
          flowIds: selectedFlowIds
        })
      })

      if (response.ok) {
        toast.success('项目更新成功')
        setOpen(false)
        onSuccess()
      } else {
        const data = await response.json()
        toast.error(data.error || '更新失败')
      }
    } catch (error) {
      toast.error('更新失败')
    } finally {
      setIsLoading(false)
    }
  }

  const toggleFlowSelection = (flowId: string) => {
    setSelectedFlowIds(prev =>
      prev.includes(flowId)
        ? prev.filter(id => id !== flowId)
        : [...prev, flowId]
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>编辑项目</DialogTitle>
          <DialogDescription>
            修改项目信息和流程模板
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-project-name">项目名称 *</Label>
                <Input
                  id="edit-project-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：ERP系统开发项目"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-start-date">开始时间 *</Label>
                  <Input
                    id="edit-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-end-date">结束时间 *</Label>
                  <Input
                    id="edit-end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>流程模板</Label>
                <div className="grid gap-2 max-h-48 overflow-y-auto border rounded-md p-3">
                  {presetFlows.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      暂无流程模板，请先在管理后台创建
                    </p>
                  ) : (
                    presetFlows.map((flow) => (
                      <div
                        key={flow.id}
                        className="flex items-center gap-2 p-2 hover:bg-muted rounded cursor-pointer"
                        onClick={() => toggleFlowSelection(flow.id)}
                      >
                        <input
                          type="checkbox"
                          checked={selectedFlowIds.includes(flow.id)}
                          onChange={() => {}}
                          className="pointer-events-none"
                        />
                        <span className="text-sm flex-1">{flow.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {flow.subFlows.length} 个子流程
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  注意：取消选择流程模板将删除该项目下该流程的所有进度数据
                </p>
              </div>
            </div>
          </ScrollArea>

          <div className="flex justify-end gap-2 px-6 py-4 border-t">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? '更新中...' : '保存'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}


// 流程展示组件
function FlowDisplay() {
  const [displayData, setDisplayData] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedProject, setSelectedProject] = useState<any>(null)
  const [viewFlowProject, setViewFlowProject] = useState<any>(null)
  const [projectFlows, setProjectFlows] = useState<any[]>([])
  const [projectWarnings, setProjectWarnings] = useState<string[]>([])
  const [loadingFlows, setLoadingFlows] = useState(false)
  const [expandedFlows, setExpandedFlows] = useState<Set<string>>(new Set())

  // 辅助函数：将扁平的分支数组转换为树形结构
  const buildBranchTree = (flatBranches: any[]): any[] => {
    const branchMap = new Map<string, any>()
    const result: any[] = []

    // 第一步：创建分支映射
    flatBranches.forEach(branch => {
      branchMap.set(branch.id, { ...branch, children: [] })
    })

    // 第二步：构建树形结构
    flatBranches.forEach(branch => {
      const treeNode = branchMap.get(branch.id)
      if (!treeNode) return

      if (branch.parentId && branchMap.has(branch.parentId)) {
        // 有父分支，添加到父分支的 children 数组
        const parent = branchMap.get(branch.parentId)
        if (parent) {
          parent.children.push(treeNode)
        }
      } else {
        // 顶层分支，添加到结果数组
        result.push(treeNode)
      }
    })

    return result
  }

  useEffect(() => {
    loadDisplayData()
  }, [])

  // 当 selectedProject 改变时，加载警告
  useEffect(() => {
    if (selectedProject && selectedProject.projectId) {
      loadProjectWarnings(selectedProject.projectId)
    }
  }, [selectedProject])

  const loadDisplayData = async () => {
    try {
      const response = await fetch('/api/display')
      if (response.ok) {
        const data = await response.json()
        console.log('=== 流程展示数据加载成功 ===')
        console.log('response status:', response.status)
        console.log('data keys:', Object.keys(data))
        console.log('displayData type:', typeof data.displayData)
        console.log('displayData is array:', Array.isArray(data.displayData))
        console.log('displayData length:', data.displayData?.length)

        // 打印每个流程的分支树项目数据
        data.displayData.forEach((flowData: any) => {
          console.log(`\n流程: ${flowData.flowName}`)
          console.log('flowData keys:', Object.keys(flowData))
          flowData.nodeStats.forEach((node: any) => {
            console.log(`\n子流程: ${node.subFlowName}`)
            console.log('node keys:', Object.keys(node))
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
        })

        console.log('\n=== 设置 displayData 到状态 ===')
        setDisplayData(data.displayData)
      } else {
        toast.error('加载展示数据失败')
      }
    } catch (error) {
      toast.error('加载展示数据失败')
    } finally {
      setIsLoading(false)
    }
  }

  const loadProjectWarnings = async (projectId: string) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/warnings`)
      if (response.ok) {
        const data = await response.json()
        setProjectWarnings(data.warnings || [])
      }
    } catch (error) {
      console.error('加载警告失败:', error)
    }
  }

  const handleViewProjectFlow = async (project: any) => {
    setLoadingFlows(true)
    setProjectWarnings([]) // 清空之前的警告
    try {
      const response = await fetch(`/api/projects/${project.projectId}/flows`)
      if (response.ok) {
        const flows = await response.json()
        setProjectFlows(flows)
        setViewFlowProject(project)

        // 加载项目警告
        loadProjectWarnings(project.projectId)
      } else {
        toast.error('加载项目流程失败')
      }
    } catch (error) {
      toast.error('加载项目流程失败')
    } finally {
      setLoadingFlows(false)
    }
  }

  return (
    <>
      {isLoading ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-muted-foreground">加载中...</div>
          </CardContent>
        </Card>
      ) : displayData.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BarChart3 className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">暂无展示数据</p>
            <p className="text-sm text-muted-foreground mt-2">
              请先在管理后台创建并设置为展示的流程
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {displayData.map((flowData) => {
            const isExpanded = expandedFlows.has(flowData.flowId)
            const toggleExpanded = () => {
              setExpandedFlows(prev => {
                const next = new Set(prev)
                if (next.has(flowData.flowId)) {
                  next.delete(flowData.flowId)
                } else {
                  next.add(flowData.flowId)
                }
                return next
              })
            }

            return (
              <Card key={flowData.flowId} className="overflow-hidden">
                <CardHeader
                  className="border-b bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={toggleExpanded}
                >
                  <CardTitle className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 flex-shrink-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleExpanded()
                        }}
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronRight className="h-3 w-3" />
                        )}
                      </Button>
                      <BarChart3 className="h-5 w-5" />
                      {flowData.flowName}
                    </div>
                  </CardTitle>
                </CardHeader>
                {isExpanded && (
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      {flowData.nodeStats.map((node: any) => (
                        <NodeStatCard
                          key={node.subFlowId}
                          node={node}
                          onProjectClick={(project) => setSelectedProject(project)}
                          onViewProjectFlow={handleViewProjectFlow}
                          onReloadData={loadDisplayData}
                        />
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {/* 项目详情对话框 */}
      <Dialog
        open={!!selectedProject}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedProject(null)
            setProjectWarnings([])
          }
        }}
      >
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>项目详情</DialogTitle>
          </DialogHeader>
          {selectedProject && (
            <ScrollArea className="flex-1 px-6 py-4">
              <div className="space-y-4">
                {/* 警告提示 */}
                {projectWarnings.length > 0 && (
                  <div className="space-y-2">
                    {projectWarnings.map((warning, index) => (
                      <div key={index} className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                        <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-amber-800 dark:text-amber-200">{warning}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <Label className="text-sm text-muted-foreground">项目名称</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-lg font-medium">{selectedProject.projectName}</p>
                    {projectWarnings.length > 0 && (
                      <Badge variant="destructive" className="flex items-center gap-1 text-xs">
                        <AlertTriangle className="h-3 w-3" />
                        {projectWarnings.length} 个警告
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">负责人</Label>
                    <p>{selectedProject.manager?.username || '未知'}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">代表</Label>
                    <p>{selectedProject.representative?.username || '未知'}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">开始时间</Label>
                    <p>{new Date(selectedProject.startDate).toLocaleDateString('zh-CN')}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">结束时间</Label>
                    <p>{new Date(selectedProject.endDate).toLocaleDateString('zh-CN')}</p>
                  </div>
                </div>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>

      {/* 查看项目流程对话框 */}
      <Dialog
        open={!!viewFlowProject}
        onOpenChange={(open) => !open && setViewFlowProject(null)}
      >
        <DialogContent className="sm:max-w-[800px] h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0 flex flex-row items-center gap-3 px-6">
            <div className="flex-1">
              <DialogTitle>项目流程详情</DialogTitle>
            </div>
            <Button
              variant="outline"
              size="lg"
              onClick={() => setViewFlowProject(null)}
              className="gap-2 hover:bg-primary/10 border-2 hover:border-primary transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </Button>
          </DialogHeader>
          {viewFlowProject && (
            <ScrollArea className="flex-1 px-6 py-4 min-h-0">
              {loadingFlows ? (
                <div className="text-center text-muted-foreground py-8">
                  加载中...
                </div>
              ) : projectFlows.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  暂无流程信息
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 警告提示 */}
                  {projectWarnings.length > 0 && (
                    <div className="space-y-2">
                      {projectWarnings.map((warning, index) => (
                        <div key={index} className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                          <p className="text-sm text-amber-800 dark:text-amber-200">{warning}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 项目基本信息 */}
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="font-medium text-foreground flex-1">{viewFlowProject.projectName}</div>
                      {projectWarnings.length > 0 && (
                        <Badge variant="destructive" className="flex items-center gap-1 text-xs">
                          <AlertTriangle className="h-3 w-3" />
                          {projectWarnings.length} 个警告
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {viewFlowProject.manager?.username} / {viewFlowProject.representative?.username}
                    </div>
                  </div>

                  {/* 流程列表 */}
                  <div className="space-y-4">
                    {projectFlows.map((pf: any) => (
                      <Card key={pf.id} className="border overflow-hidden">
                        <CardHeader className="py-3 flex-shrink-0">
                          <CardTitle className="text-base font-medium">{pf.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="py-3 min-h-0">
                          {pf.presetFlow?.subFlows && pf.presetFlow.subFlows.length > 0 && (
                            <div className="space-y-3">
                              {pf.presetFlow.subFlows.map((subFlow: any) => {
                                // 获取该子流程下的所有当前进度
                                const currentProgresses = pf.progresses?.filter(
                                  (p: any) => p.subFlowId === subFlow.id && p.isCurrent
                                ) || []

                                // 判断是否只选了子流程（没有选分支）
                                const hasSubFlowOnly = currentProgresses.some(p => !p.branchFlowId)
                                // 判断是否选了分支
                                const hasBranches = currentProgresses.some(p => p.branchFlowId)

                                // 提取所有已选分支ID
                                const selectedBranchIds = new Set<string>(
                                  currentProgresses
                                    .filter((p: any) => p.branchFlowId)
                                    .map((p: any) => p.branchFlowId)
                                )

                                return (
                                  <div key={subFlow.id} className="border rounded-lg p-3 space-y-2">
                                    {/* 子流程标题 - 只有没选分支时才显示当前进度徽标 */}
                                    <div className="flex items-center justify-between">
                                      <span className="font-medium text-sm">{subFlow.name}</span>
                                      {!hasBranches && hasSubFlowOnly && (
                                        <Badge variant="default" className="text-xs">
                                          当前进度
                                        </Badge>
                                      )}
                                    </div>

                                    {/* 分支树显示 - 无分支时不显示任何内容 */}
                                    {subFlow.branchFlows && subFlow.branchFlows.length > 0 && (
                                      <div className="ml-2">
                                        <BranchTreeDisplay
                                          branches={buildBranchTree(subFlow.branchFlows)}
                                          selectedBranchIds={selectedBranchIds}
                                        />
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

// 节点统计卡片
function NodeStatCard({
  node,
  onProjectClick,
  onViewProjectFlow,
  onReloadData
}: {
  node: any
  onProjectClick: (project: any) => void
  onViewProjectFlow: (project: any) => void
  onReloadData: () => void
}) {
  // 判断子流程是否有分支
  const hasBranches = node.branchTree && node.branchTree.length > 0

  const [expanded, setExpanded] = useState(hasBranches) // 有分支的子流程默认展开
  const [expandedBranches, setExpandedBranches] = useState<{ [key: string]: boolean }>(() => {
    // 初始化：默认展开所有有子分支的分支
    const initialExpanded: { [key: string]: boolean } = {}

    const expandAllBranches = (branches: any[]) => {
      branches.forEach((branch: any) => {
        // 只有当分支有子分支时才展开
        if (branch.children && branch.children.length > 0) {
          initialExpanded[branch.id] = true
          expandAllBranches(branch.children)
        }
      })
    }

    if (hasBranches && node.branchTree) {
      expandAllBranches(node.branchTree)
    }

    return initialExpanded
  })
  const [showProjectsDialog, setShowProjectsDialog] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState<any>(null)
  const [showSubFlowProjects, setShowSubFlowProjects] = useState(false)
  const [projectWarnings, setProjectWarnings] = useState<Map<string, string[]>>(new Map())

  // 组件挂载时检查数据
  useEffect(() => {
    if (node.branchTree) {
      console.log(`\n=== NodeStatCard 检查数据 (${node.subFlowName}) ===`)
      console.log('node.branchTree:', JSON.stringify(node.branchTree, null, 2))
      const checkBranchTree = (branches: any[], level = 0) => {
        branches.forEach((branch: any, idx: number) => {
          const hasProjects = branch.projects && branch.projects.length > 0
          const dataConsistent = (branch.projectCount > 0) === hasProjects

          console.log('  '.repeat(level) + `[${idx}] ${branch.name}`, {
            id: branch.id,
            projectCount: branch.projectCount,
            projectsLength: branch.projects?.length,
            hasProjects,
            dataConsistent,
            projects: branch.projects?.slice(0, 2) // 只打印前2个项目
          })

          if (!dataConsistent) {
            console.warn('  '.repeat(level) + `⚠️ ${branch.name} 数据不一致！`)
            console.warn('  '.repeat(level) + `projectCount=${branch.projectCount}, projects.length=${branch.projects?.length}`)
          }

          if (branch.children && branch.children.length > 0) {
            checkBranchTree(branch.children, level + 1)
          }
        })
      }
      checkBranchTree(node.branchTree)
    }
  }, [node])

  const toggleBranch = (branchId: string) => {
    setExpandedBranches(prev => ({
      ...prev,
      [branchId]: !prev[branchId]
    }))
  }

  const handleSubFlowBadgeClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    console.log('点击子流程徽标:', node.subFlowName)
    console.log('子流程项目:', node.subFlowProjects)
    setShowSubFlowProjects(true)
    setShowProjectsDialog(true)

    // 加载子流程项目的警告
    loadProjectWarnings(node.subFlowProjects || [])
  }

  // 加载项目警告
  const loadProjectWarnings = async (projects: any[]) => {
    const warningMap = new Map<string, string[]>()

    for (const project of projects) {
      if (project.projectId) {
        try {
          const response = await fetch(`/api/projects/${project.projectId}/warnings`)
          if (response.ok) {
            const data = await response.json()
            warningMap.set(project.projectId, data.warnings || [])
          }
        } catch (error) {
          console.error('加载警告失败:', error)
        }
      }
    }

    setProjectWarnings(warningMap)
  }

  // 辅助函数：递归收集分支及其所有子分支的所有项目
  const collectAllProjects = (branch: any, level = 0): any[] => {
    const indent = '  '.repeat(level)
    const allProjects: any[] = []

    console.log(indent + `collectAllProjects: 处理分支 "${branch.name}" (ID: ${branch.id})`)

    // 添加当前分支的项目
    if (branch.projects && Array.isArray(branch.projects)) {
      console.log(indent + `  当前分支有 ${branch.projects.length} 个项目:`, branch.projects.map((p: any) => p.projectName))
      allProjects.push(...branch.projects)
    } else {
      console.log(indent + `  当前分支没有项目`)
    }

    // 递归添加子分支的项目
    if (branch.children && Array.isArray(branch.children)) {
      console.log(indent + `  当前分支有 ${branch.children.length} 个子分支`)
      branch.children.forEach((child: any) => {
        const childProjects = collectAllProjects(child, level + 1)
        allProjects.push(...childProjects)
      })
    } else {
      console.log(indent + `  当前分支没有子分支`)
    }

    console.log(indent + `collectAllProjects: 分支 "${branch.name}" 收集完成，共 ${allProjects.length} 个项目`)
    return allProjects
  }

  // 辅助函数：去重项目（根据 projectId）
  const deduplicateProjects = (projects: any[]): any[] => {
    const projectMap = new Map<string, any>()
    projects.forEach(project => {
      if (project && project.projectId) {
        if (!projectMap.has(project.projectId)) {
          projectMap.set(project.projectId, project)
        } else {
          console.warn('⚠️ 发现重复项目，已去重:', project.projectId, project.projectName)
        }
      }
    })
    return Array.from(projectMap.values())
  }

  const handleBranchBadgeClick = (e: React.MouseEvent, branch: any) => {
    e.stopPropagation()
    e.preventDefault()  // 额外阻止默认行为

    // 打印调用栈信息，帮助调试
    const stack = new Error().stack
    console.log('\n=== handleBranchBadgeClick 调用栈 ===')
    console.log('前5行调用栈:')
    console.log(stack?.split('\n').slice(1, 6).join('\n'))

    // 检查 branch 对象是否有效
    if (!branch) {
      console.error('分支对象为空')
      return
    }

    console.log('\n=== 点击分支徽标 ===')
    console.log('分支名称:', branch.name)
    console.log('分支ID:', branch.id)
    console.log('parentId:', branch.parentId)
    console.log('branch对象类型:', typeof branch)
    console.log('branch是数组吗:', Array.isArray(branch))

    console.log('完整 branch 对象:', JSON.stringify(branch, null, 2))

    // 打印 branch 对象的关键属性
    console.log('分支对象的所有键:', Object.keys(branch))
    console.log('branch.projectCount:', branch.projectCount)
    console.log('branch.projects:', branch.projects)
    console.log('branch.projects类型:', typeof branch.projects)
    console.log('branch.projects是数组吗:', Array.isArray(branch.projects))
    console.log('branch.projects长度:', branch.projects?.length)

    // 数据完整性检查：确保 branch.projects 的长度等于 branch.projectCount
    if (branch.projectCount !== (branch.projects?.length || 0)) {
      console.error('❌ 数据不一致：branch.projectCount 和 branch.projects.length 不相等！')
      console.error('  branch.projectCount:', branch.projectCount)
      console.error('  branch.projects.length:', branch.projects?.length || 0)
      console.error('  branch.projects:', branch.projects)
      console.error('  branch.name:', branch.name)
      console.error('  branch.id:', branch.id)
    }

    console.log('branch.children:', branch.children)
    console.log('branch.children类型:', typeof branch.children)
    console.log('branch.children是数组吗:', Array.isArray(branch.children))
    console.log('branch.children长度:', branch.children?.length)

    // 智能选择要显示的项目：
    // 1. 如果分支有自己的项目，只显示自己的项目（保证徽标和对话框一致）
    // 2. 如果分支没有项目，但有子分支，递归收集所有子分支的项目
    let projectsToShow: any[] = []

    // 严格判断：只有当 branch.projects 存在且长度大于0时，才显示自己的项目
    const hasOwnProjects = branch.projects && Array.isArray(branch.projects) && branch.projects.length > 0

    console.log('\n=== 决策逻辑 ===')
    console.log('branch.projects 存在:', !!branch.projects)
    console.log('branch.projects 是数组:', Array.isArray(branch.projects))
    console.log('branch.projects 长度:', branch.projects?.length || 0)
    console.log('branch.projectCount:', branch.projectCount)
    console.log('hasOwnProjects:', hasOwnProjects)
    console.log('hasChildren:', !!(branch.children && branch.children.length > 0))

    if (hasOwnProjects) {
      // 分支有自己的项目，只显示自己的项目（使用 slice 创建新数组）
      projectsToShow = branch.projects.slice()

      // 检查数量一致性，如果不一致，只保留前 projectCount 个项目
      if (projectsToShow.length !== branch.projectCount) {
        console.log('⚠️ 警告：branch.projects.length (' + projectsToShow.length + ') != branch.projectCount (' + branch.projectCount + ')')
        console.log('⚠️ 这可能是数据不一致的问题。将只保留前', branch.projectCount, '个项目以与徽标保持一致。')
        projectsToShow = projectsToShow.slice(0, branch.projectCount)
      }

      console.log('✅ 决策：分支有自己的项目，显示自己的项目（共', projectsToShow.length, '个）')
      console.log('  项目列表:', projectsToShow.map((p: any) => p.projectName))
      console.log('  项目ID列表:', projectsToShow.map((p: any) => p.projectId))
    } else if (branch.children && Array.isArray(branch.children) && branch.children.length > 0) {
      // 分支没有项目，但有子分支，递归收集所有子分支的项目
      console.log('✅ 决策：分支没有项目，但有子分支，准备递归收集...')
      projectsToShow = collectAllProjects(branch)
      console.log('✅ 递归收集完成，共收集', projectsToShow.length, '个项目')
      console.log('  项目列表:', projectsToShow.map((p: any) => p.projectName))
      console.log('  项目ID列表:', projectsToShow.map((p: any) => p.projectId))
    } else {
      console.log('⚠️ 决策：分支既没有项目也没有子分支，显示空列表')
    }

    // 打印项目列表
    if (projectsToShow.length > 0) {
      console.log('✅ 要显示的项目列表（去重前）:')
      projectsToShow.forEach((p: any, idx: number) => {
        console.log(`  [${idx}]`, {
          projectId: p.projectId,
          projectName: p.projectName,
          manager: p.manager,
          representative: p.representative
        })
      })
    }

    // 去重项目（防止重复）
    const uniqueProjects = deduplicateProjects(projectsToShow)
    console.log('去重后的项目数量:', uniqueProjects.length)
    if (uniqueProjects.length !== projectsToShow.length) {
      console.log('⚠️ 发现重复项目，去重后从', projectsToShow.length, '个减少到', uniqueProjects.length, '个')
      // 打印去重后的项目
      uniqueProjects.forEach((p: any, idx: number) => {
        console.log(`  [${idx}] 去重后:`, p.projectId, p.projectName)
      })
    }

    // 创建分支副本（使用去重后的项目）
    const branchCopy = {
      ...branch,
      projects: uniqueProjects
    }

    console.log('\n创建 branchCopy:')
    console.log('branchCopy.projects:', branchCopy.projects)
    console.log('branchCopy.projects长度:', branchCopy.projects.length)
    console.log('branchCopy.projectCount:', branchCopy.projectCount)

    // 说明显示的项目数量
    if (branch.projects && branch.projects.length > 0) {
      // 分支有自己的项目，应该和徽标数量一致
      if (branchCopy.projectCount !== branchCopy.projects.length) {
        console.warn('⚠️ 警告：分支有项目，但 projectCount 和 projects.length 不一致！')
        console.warn('  projectCount:', branchCopy.projectCount)
        console.warn('  projects.length:', branchCopy.projects.length)
      } else {
        console.log('✅ 验证通过：徽标和对话框显示的项目数量一致（', branchCopy.projectCount, '个）')
      }
    } else if (branch.children && branch.children.length > 0) {
      // 分支没有项目，显示子分支的项目，数量可能不一致（这是正常的）
      console.log('✅ 分支没有项目，显示子分支的项目（共', branchCopy.projects.length, '个）')
      console.log('   注意：这个数量可能大于徽标的 projectCount（', branch.projectCount, '），这是正常的')
    }

    // 直接使用 branchCopy，不再深拷贝（避免不必要的操作）
    console.log('准备设置 selectedBranch：')
    console.log('  分支名称:', branchCopy.name)
    console.log('  项目数量:', branchCopy.projects.length)
    console.log('  projectCount:', branchCopy.projectCount)

    setSelectedBranch(branchCopy)
    setShowSubFlowProjects(false)
    setShowProjectsDialog(true)

    // 加载分支项目的警告
    loadProjectWarnings(branchCopy.projects || [])
  }

  return (
    <div className="border rounded-lg p-4 bg-card">
      <div
        className="flex items-center justify-between gap-3"
        onClick={() => node.branchTree && node.branchTree.length > 0 && node.projectCount > 0 && setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* 只有有分支的子流程才显示展开/折叠按钮 */}
          {node.branchTree && node.branchTree.length > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 flex-shrink-0"
              onClick={(e) => {
                e.stopPropagation()
                setExpanded(!expanded)
              }}
            >
              {expanded ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </Button>
          ) : null}

          <Eye className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <span className="font-medium truncate">{node.subFlowName}</span>
        </div>
        <Badge
          variant="outline"
          className="flex-shrink-0 cursor-pointer hover:bg-primary/10 transition-colors"
          onClick={handleSubFlowBadgeClick}
        >
          {node.subFlowProjects?.length || 0} 个项目
        </Badge>
      </div>

      {expanded && (
        <div className="mt-4 space-y-3 pl-9">
          {/* 分支树 */}
          {node.branchTree && node.branchTree.length > 0 && (
            <div className="space-y-2 border-l-2 border-primary/20 pl-4">
              {node.branchTree.map((branch: any) => (
                <BranchTreeItem
                  key={branch.id}
                  branch={branch}
                  level={0}
                  isExpanded={expandedBranches[branch.id] || false}
                  onToggle={() => toggleBranch(branch.id)}
                  onBadgeClick={handleBranchBadgeClick}
                  expandedBranches={expandedBranches}
                  toggleBranch={toggleBranch}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 项目列表对话框 */}
      <Dialog open={showProjectsDialog} onOpenChange={(open) => {
        console.log('Dialog onOpenChange:', open)
        setShowProjectsDialog(open)
      }}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {showSubFlowProjects
                ? `${node.subFlowName} - 项目列表（共 ${node.subFlowProjects?.length || 0} 个项目）`
                : `${selectedBranch?.name} - 项目列表（共 ${selectedBranch?.projects?.length || 0} 个项目）`
              }
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="flex-1 px-6 py-4">
            {(() => {
              console.log('=== Dialog render ===')
              console.log('showSubFlowProjects:', showSubFlowProjects)
              console.log('selectedBranch:', selectedBranch)
              console.log('selectedBranch exists:', !!selectedBranch)

              if (selectedBranch) {
                console.log('selectedBranch.id:', selectedBranch.id)
                console.log('selectedBranch.name:', selectedBranch.name)
                console.log('selectedBranch.projectCount:', selectedBranch.projectCount)
                console.log('selectedBranch.projects:', selectedBranch.projects)
                console.log('selectedBranch.projects 存在:', !!selectedBranch.projects)
                console.log('selectedBranch.projects 是数组:', Array.isArray(selectedBranch.projects))
                console.log('selectedBranch.projects length:', selectedBranch.projects?.length)

                if (selectedBranch.projects && selectedBranch.projects.length > 0) {
                  console.log('selectedBranch.projects 内容:')
                  selectedBranch.projects.forEach((p: any, idx: number) => {
                    console.log(`  [${idx}]`, {
                      projectId: p.projectId,
                      projectName: p.projectName,
                      manager: p.manager,
                      representative: p.representative
                    })
                  })
                } else {
                  console.warn('selectedBranch.projects 为空或不存在！')
                }
              } else {
                console.warn('selectedBranch 为空！')
              }

              console.log('hasSubFlowProjects:', !!node.subFlowProjects)
              console.log('subFlowProjectsLength:', node.subFlowProjects?.length)
              return null
            })()}
            <div className="space-y-3">
              <div>
                {(() => {
                  console.log('\n=== Dialog render ===')
                  console.log('showSubFlowProjects:', showSubFlowProjects)
                  console.log('selectedBranch:', selectedBranch)
                  console.log('selectedBranch 存在:', !!selectedBranch)
                  console.log('selectedBranch?.projects:', selectedBranch?.projects)
                  console.log('selectedBranch?.projects?.length:', selectedBranch?.projects?.length)
                  console.log('node.subFlowProjects:', node.subFlowProjects)
                  console.log('node.subFlowProjects?.length:', node.subFlowProjects?.length)
                  return null
                })()}

                {/* 判断逻辑：如果有 selectedBranch 且有数据，显示分支项目；否则显示子流程项目 */}
                {selectedBranch && selectedBranch.projects && Array.isArray(selectedBranch.projects) && selectedBranch.projects.length > 0 ? (
                  <div>
                    {selectedBranch.projects.map((project: any) => {
                      const warnings = projectWarnings.get(project.projectId) || []
                      return (
                        <div
                          key={project.projectId}
                          className="p-4 hover:bg-muted rounded-lg cursor-pointer transition-colors border border-border/50 mb-2"
                          onClick={() => {
                            // 不关闭项目列表对话框，直接打开项目流程详情对话框
                            // 这样点击返回按钮时可以返回到项目列表
                            onViewProjectFlow(project)
                          }}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <div className="font-medium text-foreground flex-1">{project.projectName}</div>
                            {warnings.length > 0 && (
                              <Badge variant="destructive" className="flex items-center gap-1 text-xs">
                                <AlertTriangle className="h-3 w-3" />
                                {warnings.length} 个警告
                              </Badge>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground flex items-center gap-2 mb-2">
                            <Users className="h-3 w-3" />
                            <span>{project.manager?.username} / {project.representative?.username}</span>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {new Date(project.startDate).toLocaleDateString('zh-CN')} - {new Date(project.endDate).toLocaleDateString('zh-CN')}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : selectedBranch ? (
                  // selectedBranch 存在但没有项目
                  <div className="text-center text-muted-foreground py-8">
                    暂无项目
                  </div>
                ) : (
                  // 显示子流程项目
                  <div>
                    <div className="text-sm text-muted-foreground mb-3 pb-2 border-b">
                      子流程：{node.subFlowName}（共 {node.subFlowProjects?.length || 0} 个项目）
                    </div>
                    {node.subFlowProjects && node.subFlowProjects.length > 0 ? (
                      node.subFlowProjects.map((project: any) => {
                        const warnings = projectWarnings.get(project.projectId) || []
                        return (
                          <div
                            key={project.projectId}
                            className="p-4 hover:bg-muted rounded-lg cursor-pointer transition-colors border border-border/50 mb-2"
                            onClick={() => {
                              // 不关闭项目列表对话框，直接打开项目流程详情对话框
                              // 这样点击返回按钮时可以返回到项目列表
                              onViewProjectFlow(project)
                            }}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <div className="font-medium text-foreground flex-1">{project.projectName}</div>
                              {warnings.length > 0 && (
                                <Badge variant="destructive" className="flex items-center gap-1 text-xs">
                                  <AlertTriangle className="h-3 w-3" />
                                  {warnings.length} 个警告
                                </Badge>
                              )}
                            </div>
                            <div className="text-sm text-muted-foreground flex items-center gap-2 mb-2">
                              <Users className="h-3 w-3" />
                              <span>{project.manager?.username} / {project.representative?.username}</span>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {new Date(project.startDate).toLocaleDateString('zh-CN')} - {new Date(project.endDate).toLocaleDateString('zh-CN')}
                            </div>
                          </div>
                        )
                      })
                    ) : (
                      <div className="text-center text-muted-foreground py-8">
                        暂无项目
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// 分支树项组件（支持无限层级）
function BranchTreeItem({
  branch,
  level,
  isExpanded,
  onToggle,
  onBadgeClick,
  expandedBranches,
  toggleBranch
}: {
  branch: any
  level: number
  isExpanded: boolean
  onToggle: () => void
  onBadgeClick: (e: React.MouseEvent, branch: any) => void
  expandedBranches: { [key: string]: boolean }
  toggleBranch: (branchId: string) => void
}) {
  if (!branch) {
    console.error('BranchTreeItem: branch 对象为空')
    return null
  }

  const hasChildren = branch.children && branch.children.length > 0

  return (
    <div>
      <div
        className={`flex items-center gap-2 py-2 rounded-md hover:bg-muted/50 transition-colors ${
          level > 0 ? 'ml-4' : ''
        }`}
      >
        {hasChildren && (
          <Button
            variant="ghost"
            size="sm"
            className="h-5 w-5 p-0 flex-shrink-0"
            onClick={(e) => {
              e.stopPropagation()
              onToggle()
            }}
          >
            {isExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </Button>
        )}
        <span className="font-medium text-sm flex-1 truncate">{branch.name || '未知分支'}</span>
        <Badge
          variant="outline"
          className="text-xs flex-shrink-0 cursor-pointer hover:bg-primary/10 transition-colors"
          onClick={(e) => {
            e.stopPropagation()  // 阻止事件冒泡到父级元素
            console.log('\n=== BranchTreeItem Badge Click ===')
            console.log('分支名称:', branch.name)
            console.log('分支ID:', branch.id)
            console.log('projectCount:', branch.projectCount)
            console.log('projects:', branch.projects)
            console.log('projects.length:', branch.projects?.length)
            console.log('children:', branch.children)
            console.log('children.length:', branch.children?.length)
            // 打印 children 的项目信息
            if (branch.children) {
              branch.children.forEach((child: any, idx: number) => {
                console.log(`  子分支 [${idx}] ${child.name}:`, {
                  projectCount: child.projectCount,
                  projectsLength: child.projects?.length,
                  hasProjects: child.projects && child.projects.length > 0
                })
              })
            }
            onBadgeClick(e, branch)
          }}
        >
          {branch.projectCount || 0} 个项目
        </Badge>
      </div>

      {isExpanded && hasChildren && (
        <div className="border-l-2 border-primary/20 pl-2 mt-2">
          {branch.children.map((child: any) => (
            <BranchTreeItem
              key={child.id}
              branch={child}
              level={level + 1}
              isExpanded={expandedBranches[child.id] || false}
              onToggle={() => toggleBranch(child.id)}
              onBadgeClick={onBadgeClick}
              expandedBranches={expandedBranches}
              toggleBranch={toggleBranch}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// 个人中心对话框
function ProfileDialog({
  open,
  onOpenChange,
  user
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User | null
}) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('密码修改成功')
        setCurrentPassword('')
        setNewPassword('')
        onOpenChange(false)
      } else {
        toast.error(data.error || '密码修改失败')
      }
    } catch (error) {
      toast.error('密码修改失败')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>个人中心</DialogTitle>
          <DialogDescription>修改您的账户密码</DialogDescription>
        </DialogHeader>
        <form onSubmit={handlePasswordChange}>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">用户名</label>
              <p className="text-sm text-muted-foreground">{user?.username}</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">身份</label>
              <Badge variant="secondary">
                {user?.role === 'REPRESENTATIVE' && '代表'}
                {user?.role === 'MANAGER' && '负责人'}
                {user?.role === 'ADMIN' && '管理员'}
              </Badge>
            </div>
            <div className="space-y-2">
              <label htmlFor="current-password" className="text-sm font-medium">
                当前密码
              </label>
              <input
                id="current-password"
                type="password"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="new-password" className="text-sm font-medium">
                新密码
              </label>
              <input
                id="new-password"
                type="password"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? '修改中...' : '修改密码'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// Force recompile
