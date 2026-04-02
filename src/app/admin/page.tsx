'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Settings,
  FolderTree,
  Users,
  LayoutDashboard,
  User,
  LogOut,
  Home,
  Plus,
  Edit,
  Trash2,
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
  ChevronUp,
  X,
  AlertTriangle,
  GripVertical
} from 'lucide-react'

interface User {
  id: string
  username: string
  role: 'REPRESENTATIVE' | 'MANAGER' | 'ADMIN'
}

interface BranchFlow {
  id: string
  name: string
  order: number
  parentId: string | null
  children?: BranchFlow[]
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
  order: number
  isShow: boolean
  warningEnabled: boolean
  subFlows: SubFlow[]
  warnings?: any[]
}

export default function AdminPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [presetFlows, setPresetFlows] = useState<PresetFlow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('flows')

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 拖拽至少移动8px才触发
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 处理拖拽结束
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const oldIndex = presetFlows.findIndex((flow) => flow.id === active.id)
      const newIndex = presetFlows.findIndex((flow) => flow.id === over.id)

      const newFlows = arrayMove(presetFlows, oldIndex, newIndex)

      // 更新本地状态
      setPresetFlows(newFlows)

      // 更新数据库中的顺序
      try {
        await updateFlowsOrder(newFlows)
        toast.success('流程顺序已更新')
      } catch (error) {
        toast.error('更新顺序失败')
        // 失败时恢复原顺序
        setPresetFlows(presetFlows)
      }
    }
  }

  // 更新流程顺序
  const updateFlowsOrder = async (flows: PresetFlow[]) => {
    for (let i = 0; i < flows.length; i++) {
      const flow = flows[i]
      if (flow.order !== i) {
        await fetch(`/api/flows/${flow.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ order: i })
        })
      }
    }
  }

  useEffect(() => {
    checkAuth()
    loadFlows()
  }, [])

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/me')
      if (response.ok) {
        const data = await response.json()
        if (data.user.role !== 'ADMIN') {
          router.push('/client')
        }
        setUser(data.user)
      } else {
        router.push('/')
      }
    } catch (error) {
      router.push('/')
    }
  }

  const loadFlows = async () => {
    try {
      const response = await fetch('/api/flows')
      if (response.ok) {
        const data = await response.json()
        setPresetFlows(data.presetFlows)
      }
    } catch (error) {
      toast.error('加载流程列表失败')
    } finally {
      setIsLoading(false)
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

  const getInitials = (username: string) => {
    return username.slice(0, 2).toUpperCase()
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* 顶部导航栏 */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto max-w-7xl flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Settings className="h-6 w-6" />
            <h1 className="text-xl font-bold">管理后台</h1>
          </div>

          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.push('/client')}>
              <Home className="h-4 w-4 mr-2" />
              客户端
            </Button>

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
                      管理员
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/client')}>
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  客户端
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
          <TabsList>
            <TabsTrigger value="flows">流程管理</TabsTrigger>
            <TabsTrigger value="warnings">警告规则</TabsTrigger>
            <TabsTrigger value="settings">系统设置</TabsTrigger>
          </TabsList>

          {/* 流程管理标签页 */}
          <TabsContent value="flows" className="space-y-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">流程管理</h2>
                  <p className="text-muted-foreground">
                    预设和管理流程模板
                  </p>
                </div>
                <CreateFlowDialog onSuccess={loadFlows} />
              </div>

              {isLoading ? (
                <div className="flex justify-center py-12">
                  <div className="text-muted-foreground">加载中...</div>
                </div>
              ) : presetFlows.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <FolderTree className="h-12 w-12 text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">暂无流程</p>
                    <p className="text-sm text-muted-foreground mt-2">点击上方按钮创建第一个流程</p>
                  </CardContent>
                </Card>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext items={presetFlows.map(f => f.id)} strategy={verticalListSortingStrategy}>
                    <div className="grid gap-4">
                      {presetFlows.map((flow) => (
                        <SortableFlowCard key={flow.id} flow={flow} onUpdate={loadFlows} />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </TabsContent>

          {/* 警告规则标签页 */}
          <TabsContent value="warnings" className="space-y-6">
            <WarningsPanel />
          </TabsContent>

          {/* 系统设置标签页 */}
          <TabsContent value="settings" className="space-y-6">
            <SettingsPanel />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

// 可排序的流程卡片组件
function SortableFlowCard({ flow, onUpdate }: { flow: PresetFlow; onUpdate: () => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: flow.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <FlowCard flow={flow} onUpdate={onUpdate} dragHandleProps={{ attributes, listeners, isDragging }} />
    </div>
  )
}

// 流程卡片组件
function FlowCard({
  flow,
  onUpdate,
  dragHandleProps
}: {
  flow: PresetFlow
  onUpdate: () => void
  dragHandleProps?: { attributes: any; listeners: any; isDragging: boolean }
}) {
  const [expanded, setExpanded] = useState(false)
  const [showSubFlows, setShowSubFlows] = useState<{ [key: string]: boolean }>({})
  const [warnings, setWarnings] = useState<any[]>(flow.warnings || [])
  const [showWarnings, setShowWarnings] = useState(false)

  const toggleVisibility = async () => {
    try {
      const response = await fetch(`/api/flows/${flow.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isShow: !flow.isShow })
      })

      if (response.ok) {
        toast.success('流程显示状态已更新')
        onUpdate()
      } else {
        toast.error('更新失败')
      }
    } catch (error) {
      toast.error('更新失败')
    }
  }

  const toggleWarningEnabled = async () => {
    try {
      const response = await fetch(`/api/flows/${flow.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ warningEnabled: !flow.warningEnabled })
      })

      if (response.ok) {
        toast.success('警告功能状态已更新')
        onUpdate()
      } else {
        toast.error('更新失败')
      }
    } catch (error) {
      toast.error('更新失败')
    }
  }

  const handleDelete = async () => {
    if (!confirm('确定要删除此流程吗？此操作不可恢复。')) return

    try {
      const response = await fetch(`/api/flows/${flow.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('流程删除成功')
        onUpdate()
      } else {
        toast.error('删除失败')
      }
    } catch (error) {
      toast.error('删除失败')
    }
  }

  const toggleSubFlow = (subFlowId: string) => {
    setShowSubFlows(prev => ({
      ...prev,
      [subFlowId]: !prev[subFlowId]
    }))
  }

  const loadWarnings = useCallback(async () => {
    try {
      const response = await fetch(`/api/flows/${flow.id}/warnings`)
      if (response.ok) {
        const data = await response.json()
        setWarnings(data.warnings || [])
      }
    } catch (error) {
      toast.error('加载警告规则失败')
    }
  }, [flow.id])

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (flow.warningEnabled) {
      loadWarnings()
    }
  }, [flow.warningEnabled, loadWarnings])

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* 拖拽手柄 */}
            {dragHandleProps && (
              <div
                {...dragHandleProps.attributes}
                {...dragHandleProps.listeners}
                className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors"
              >
                <GripVertical className="h-4 w-4" />
              </div>
            )}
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
            <div>
              <CardTitle className="text-lg">{flow.name}</CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={flow.isShow ? "default" : "secondary"}>
                  {flow.isShow ? '展示中' : '不展示'}
                </Badge>
                {flow.warningEnabled && (
                  <Badge variant="outline" className="bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    警告已启用
                  </Badge>
                )}
                <span className="text-sm text-muted-foreground">
                  {flow.subFlows.length} 个子流程
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={toggleVisibility}>
              {flow.isShow ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </Button>
            <EditFlowDialog flow={flow} onSuccess={onUpdate} />
            <Button variant="ghost" size="sm" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent>
          <div className="space-y-6">
            {/* 警告配置区域 */}
            <div className="border rounded-lg p-4 bg-muted/30">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  <h4 className="text-sm font-medium">进度警告配置</h4>
                </div>
                <Switch
                  checked={flow.warningEnabled}
                  onCheckedChange={toggleWarningEnabled}
                />
              </div>

              {flow.warningEnabled && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      设置项目周期中特定月份的进度警告提示
                    </p>
                    <FlowWarningDialog flowId={flow.id} subFlows={flow.subFlows} onSuccess={loadWarnings} />
                  </div>

                  {warnings.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      暂无警告规则，点击上方按钮添加
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {warnings.map((warning) => (
                        <FlowWarningItem
                          key={warning.id}
                          warning={warning}
                          flowId={flow.id}
                          subFlows={flow.subFlows}
                          onUpdate={loadWarnings}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 子流程区域 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">子流程</h4>
                <CreateSubFlowDialog flowId={flow.id} onSuccess={onUpdate} />
              </div>

              {flow.subFlows.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">
                  暂无子流程，点击上方按钮添加
                </p>
              ) : (
                <div className="space-y-2">
                  {flow.subFlows.map((subFlow) => (
                    <SubFlowItem
                      key={subFlow.id}
                      subFlow={subFlow}
                      flowId={flow.id}
                      isExpanded={showSubFlows[subFlow.id]}
                      onToggle={() => toggleSubFlow(subFlow.id)}
                      onUpdate={onUpdate}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  )
}

// 子流程项组件
function SubFlowItem({
  subFlow,
  flowId,
  isExpanded,
  onToggle,
  onUpdate
}: {
  subFlow: SubFlow
  flowId: string
  isExpanded: boolean
  onToggle: () => void
  onUpdate: () => void
}) {
  const [newBranchName, setNewBranchName] = useState('')
  const [isAdding, setIsAdding] = useState(false)

  const handleDelete = async () => {
    if (!confirm('确定要删除此子流程吗？删除后将无法恢复。')) return

    try {
      const response = await fetch(`/api/flows/${flowId}/subflows/${subFlow.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('子流程删除成功')
        onUpdate()
      } else {
        toast.error('删除失败')
      }
    } catch (error) {
      toast.error('删除失败')
    }
  }

  const handleDeleteBranch = async (branchId: string) => {
    if (!confirm('确定要删除此分支流程吗？删除后将无法恢复。')) return

    try {
      const response = await fetch(
        `/api/flows/${flowId}/subflows/${subFlow.id}/branchflows/${branchId}`,
        { method: 'DELETE' }
      )

      if (response.ok) {
        toast.success('分支流程删除成功')
        onUpdate()
      } else {
        toast.error('删除失败')
      }
    } catch (error) {
      toast.error('删除失败')
    }
  }

  const handleQuickAddBranch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBranchName.trim()) {
      toast.error('请输入分支流程名称')
      return
    }

    setIsAdding(true)
    try {
      const response = await fetch(
        `/api/flows/${flowId}/subflows/${subFlow.id}/branchflows`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: newBranchName.trim(), parentId: null })
        }
      )

      if (response.ok) {
        toast.success('分支流程添加成功')
        setNewBranchName('')
        onUpdate()
      } else {
        toast.error('添加失败')
      }
    } catch (error) {
      toast.error('添加失败')
    } finally {
      setIsAdding(false)
    }
  }

  return (
    <div className="border rounded-lg p-3 bg-muted/30">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={onToggle}
          >
            {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </Button>
          <span className="text-sm font-medium">{subFlow.name}</span>
          {subFlow.branchFlows.length > 0 && (
            <Badge variant="outline" className="text-xs">
              {subFlow.branchFlows.length} 个分支
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={handleDelete}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {isExpanded && (
        <div className="mt-3 pl-4 border-l-2 border-primary/20">
          {/* 分支列表区域 */}
          <div className="space-y-3 mb-3">
            {subFlow.branchFlows.length > 0 ? (
              subFlow.branchFlows.map((branch) => (
                <BranchFlowItem
                  key={branch.id}
                  branch={branch}
                  flowId={flowId}
                  subFlowId={subFlow.id}
                  onUpdate={onUpdate}
                />
              ))
            ) : (
              <p className="text-xs text-muted-foreground text-center py-4">
                暂无分支，请添加第一个分支
              </p>
            )}
          </div>

          {/* 添加顶层分支表单 - 独立区域 */}
          <div className="bg-muted/50 rounded-lg p-3 border border-border/50">
            <div className="text-xs font-medium text-muted-foreground mb-2">
              添加顶层分支
            </div>
            <form onSubmit={handleQuickAddBranch} className="flex gap-2 items-center">
              <Input
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                placeholder="分支名称"
                disabled={isAdding}
                className="text-sm h-9 flex-1"
              />
              <Button
                type="submit"
                variant="default"
                size="sm"
                disabled={isAdding || !newBranchName.trim()}
                className="h-9"
              >
                <Plus className="h-4 w-4 mr-1" />
                {isAdding ? "添加中..." : "添加"}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// Branch Flow Item Component (supports infinite nesting)
function BranchFlowItem({
  branch,
  flowId,
  subFlowId,
  onUpdate
}: {
  branch: BranchFlow
  flowId: string
  subFlowId: string
  onUpdate: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [newChildName, setNewChildName] = useState("")
  const [isAdding, setIsAdding] = useState(false)

  const handleDelete = async () => {
    if (!confirm("确定要删除此分支吗？")) return

    try {
      const response = await fetch(
        `/api/flows/${flowId}/subflows/${subFlowId}/branchflows/${branch.id}`,
        { method: "DELETE" }
      )

      if (response.ok) {
        toast.success("分支删除成功")
        onUpdate()
      } else {
        toast.error("删除失败")
      }
    } catch (error) {
      toast.error("删除失败")
    }
  }

  const handleQuickAddChild = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newChildName.trim()) {
      toast.error("请输入子分支名称")
      return
    }

    setIsAdding(true)
    try {
      const response = await fetch(
        `/api/flows/${flowId}/subflows/${subFlowId}/branchflows`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newChildName.trim(), parentId: branch.id })
        }
      )

      const result = await response.json()

      if (response.ok) {
        toast.success("子分支添加成功")
        setNewChildName("")
        onUpdate()
      } else {
        toast.error(result.error || "添加失败")
      }
    } catch (error) {
      toast.error("添加失败")
    } finally {
      setIsAdding(false)
    }
  }

  const hasChildren = branch.children && branch.children.length > 0

  return (
    <div className="ml-4">
      <div className="flex items-center justify-between text-sm bg-background rounded-md px-3 py-2.5 border shadow-sm">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 flex-shrink-0"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </Button>
          <span className="text-foreground font-medium truncate">{branch.name}</span>
            {branch.children && branch.children.length > 0 && (
            <Badge variant="outline" className="text-xs flex-shrink-0">
              {branch.children.length} 个子分支
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 flex-shrink-0 hover:text-destructive"
          onClick={handleDelete}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {expanded && (
        <div className="mt-3 pl-4 border-l-2 border-primary/20">
          {/* 子分支列表区域 */}
          {branch.children && branch.children.length > 0 && (
            <div className="space-y-3 mb-3">
              {branch.children.map((child) => (
                <BranchFlowItem
                  key={child.id}
                  branch={child}
                  flowId={flowId}
                  subFlowId={subFlowId}
                  onUpdate={onUpdate}
                />
              ))}
            </div>
          )}

          {/* 添加子分支表单 - 独立区域 */}
          <div className="bg-muted/50 rounded-lg p-3 border border-border/50">
            <div className="text-xs font-medium text-muted-foreground mb-2">
              添加 {branch.name} 的子分支
            </div>
            <form onSubmit={handleQuickAddChild} className="flex gap-2 items-center">
              <Input
                value={newChildName}
                onChange={(e) => setNewChildName(e.target.value)}
                placeholder="子分支名称"
                disabled={isAdding}
                className="text-sm h-9 flex-1"
              />
              <Button
                type="submit"
                variant="default"
                size="sm"
                disabled={isAdding || !newChildName.trim()}
                className="h-9"
              >
                <Plus className="h-4 w-4 mr-1" />
                {isAdding ? "添加中..." : "添加"}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}


// 创建流程对话框
function CreateFlowDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [isShow, setIsShow] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('流程名称不能为空')
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch('/api/flows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), isShow })
      })

      if (response.ok) {
        toast.success('流程创建成功')
        setName('')
        setIsShow(true)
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          创建流程
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>创建新流程</DialogTitle>
          <DialogDescription>创建预设流程模板</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="flow-name">流程名称</Label>
              <Input
                id="flow-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：软件开发流程"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="flow-show"
                checked={isShow}
                onCheckedChange={setIsShow}
              />
              <Label htmlFor="flow-show">在展示中显示此流程</Label>
            </div>
          </div>
          <div className="flex justify-end gap-2">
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

// 编辑流程对话框
function EditFlowDialog({ flow, onSuccess }: { flow: PresetFlow; onSuccess: () => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(flow.name)
  const [isShow, setIsShow] = useState(flow.isShow)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('流程名称不能为空')
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`/api/flows/${flow.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), isShow })
      })

      if (response.ok) {
        toast.success('流程更新成功')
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Edit className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>编辑流程</DialogTitle>
          <DialogDescription>修改流程信息</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-flow-name">流程名称</Label>
              <Input
                id="edit-flow-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：软件开发流程"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="edit-flow-show"
                checked={isShow}
                onCheckedChange={setIsShow}
              />
              <Label htmlFor="edit-flow-show">在展示中显示此流程</Label>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? '更新中...' : '更新'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// 创建子流程对话框
function CreateSubFlowDialog({ flowId, onSuccess }: { flowId: string; onSuccess: () => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('子流程名称不能为空')
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`/api/flows/${flowId}/subflows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() })
      })

      if (response.ok) {
        toast.success('子流程创建成功')
        setName('')
        onSuccess() // 刷新列表但不关闭对话框，方便继续添加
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 text-xs">
          <Plus className="h-3 w-3 mr-1" />
          添加子流程
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>添加子流程</DialogTitle>
          <DialogDescription>为流程添加新的子流程（可连续添加多条）</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="subflow-name">子流程名称</Label>
              <Input
                id="subflow-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：需求分析"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              完成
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

// 创建分支流程对话框
function CreateBranchFlowDialog({
  flowId,
  subFlowId,
  onSuccess
}: {
  flowId: string
  subFlowId: string
  onSuccess: () => void
}) {
  const [open, setOpen] = useState(false)
  const [branchNames, setBranchNames] = useState([''])
  const [isLoading, setIsLoading] = useState(false)

  const addBranchField = () => {
    setBranchNames([...branchNames, ''])
  }

  const removeBranchField = (index: number) => {
    setBranchNames(branchNames.filter((_, i) => i !== index))
  }

  const updateBranchName = (index: number, value: string) => {
    const newNames = [...branchNames]
    newNames[index] = value
    setBranchNames(newNames)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validNames = branchNames
      .map(name => name.trim())
      .filter(name => name.length > 0)

    if (validNames.length === 0) {
      toast.error('请至少输入一个分支流程名称')
      return
    }

    setIsLoading(true)

    try {
      // 逐个创建分支流程
      for (const name of validNames) {
        const response = await fetch(
          `/api/flows/${flowId}/subflows/${subFlowId}/branchflows`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
          }
        )

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || '创建失败')
        }
      }

      toast.success(`成功创建 ${validNames.length} 个分支流程`)
      setBranchNames(['']) // 重置为单个空输入框
      onSuccess() // 刷新列表但不关闭对话框，方便继续添加
    } catch (error: any) {
      toast.error(error.message || '创建失败')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-6 text-xs">
          <Plus className="h-3 w-3 mr-1" />
          添加
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>添加分支流程</DialogTitle>
          <DialogDescription>
            为子流程添加分支流程，可一次性添加多个
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-3">
              {branchNames.map((name, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={name}
                    onChange={(e) => updateBranchName(index, e.target.value)}
                    placeholder={`分支流程 ${index + 1}`}
                  />
                  {branchNames.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeBranchField(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addBranchField}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                添加更多分支
              </Button>
            </div>
          </ScrollArea>
          <div className="flex justify-end gap-2 px-6 py-4 border-t">
            <Button type="button" variant="outline" onClick={() => {
              setBranchNames([''])
              setOpen(false)
            }}>
              完成
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? '创建中...' : '批量创建'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// 系统设置面板组件
function SettingsPanel() {
  const [registrationCode, setRegistrationCode] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const response = await fetch('/api/settings')
      if (response.ok) {
        const data = await response.json()
        setRegistrationCode(data.registrationCode || '')
      }
    } catch (error) {
      toast.error('加载设置失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsUpdating(true)

    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationCode })
      })

      if (response.ok) {
        toast.success('设置保存成功')
      } else {
        toast.error('保存失败')
      }
    } catch (error) {
      toast.error('保存失败')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">系统设置</h2>
        <p className="text-muted-foreground">
          管理系统配置和注册码
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="text-muted-foreground">加载中...</div>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>注册码设置</CardTitle>
            <CardDescription>
              设置用户注册时需要填写的注册码，留空表示关闭注册功能
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="registration-code">注册码</Label>
                <Input
                  id="registration-code"
                  type="text"
                  placeholder="请输入注册码"
                  value={registrationCode}
                  onChange={(e) => setRegistrationCode(e.target.value)}
                />
                <p className="text-sm text-muted-foreground">
                  如果注册码为空，将无法进行用户注册
                </p>
              </div>
              <Button type="submit" disabled={isUpdating}>
                {isUpdating ? '保存中...' : '保存设置'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// 警告规则面板组件
function WarningsPanel() {
  const [warnings, setWarnings] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadWarnings()
  }, [])

  const loadWarnings = async () => {
    try {
      const response = await fetch('/api/warnings')
      if (response.ok) {
        const data = await response.json()
        setWarnings(data.warnings || [])
      }
    } catch (error) {
      toast.error('加载警告规则失败')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">警告规则</h2>
          <p className="text-muted-foreground">
            设置项目周期中的进度警告提示
          </p>
        </div>
        <CreateWarningDialog onSuccess={loadWarnings} />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="text-muted-foreground">加载中...</div>
        </div>
      ) : warnings.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertTriangle className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">暂无警告规则</p>
            <p className="text-sm text-muted-foreground mt-2">点击上方按钮创建第一个警告规则</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {warnings.map((warning) => (
            <WarningCard key={warning.id} warning={warning} onUpdate={loadWarnings} />
          ))}
        </div>
      )}
    </div>
  )
}

// 警告规则卡片组件
function WarningCard({ warning, onUpdate }: { warning: any; onUpdate: () => void }) {
  const [isEditing, setIsEditing] = useState(false)
  const [month, setMonth] = useState(warning.month)
  const [message, setMessage] = useState(warning.message)
  const [isEnabled, setIsEnabled] = useState(warning.isEnabled)
  const [isUpdating, setIsUpdating] = useState(false)

  const handleUpdate = async () => {
    setIsUpdating(true)
    try {
      const response = await fetch(`/api/warnings/${warning.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, message, isEnabled })
      })

      if (response.ok) {
        toast.success('警告规则已更新')
        setIsEditing(false)
        onUpdate()
      } else {
        toast.error('更新失败')
      }
    } catch (error) {
      toast.error('更新失败')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('确定要删除此警告规则吗？')) return

    try {
      const response = await fetch(`/api/warnings/${warning.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('警告规则删除成功')
        onUpdate()
      } else {
        toast.error('删除失败')
      }
    } catch (error) {
      toast.error('删除失败')
    }
  }

  return (
    <Card>
      <CardContent className="p-6">
        {isEditing ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-month">第几个月</Label>
              <Input
                id="edit-month"
                type="number"
                min="1"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-message">警告消息</Label>
              <Input
                id="edit-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="例如：第3个月应该完成需求分析"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                checked={isEnabled}
                onCheckedChange={setIsEnabled}
              />
              <Label>启用此规则</Label>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => {
                setIsEditing(false)
                setMonth(warning.month)
                setMessage(warning.message)
                setIsEnabled(warning.isEnabled)
              }}>
                取消
              </Button>
              <Button onClick={handleUpdate} disabled={isUpdating}>
                {isUpdating ? '保存中...' : '保存'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`flex items-center justify-center w-12 h-12 rounded-lg ${isEnabled ? 'bg-amber-100 dark:bg-amber-900/20' : 'bg-muted'}`}>
                <AlertTriangle className={`h-6 w-6 ${isEnabled ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">第 {warning.month} 个月</span>
                  <Badge variant={warning.isEnabled ? 'default' : 'secondary'}>
                    {warning.isEnabled ? '已启用' : '已禁用'}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{warning.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={handleDelete}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// 创建警告规则对话框组件
function CreateWarningDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(1)
  const [message, setMessage] = useState('')
  const [isEnabled, setIsEnabled] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || month < 1) {
      toast.error('请填写正确的月份和警告消息')
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch('/api/warnings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, message, isEnabled })
      })

      if (response.ok) {
        toast.success('警告规则创建成功')
        setMonth(1)
        setMessage('')
        setIsEnabled(true)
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          添加警告规则
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>创建警告规则</DialogTitle>
          <DialogDescription>
            设置项目周期中特定月份的进度警告
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="warning-month">第几个月</Label>
              <Input
                id="warning-month"
                type="number"
                min="1"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                placeholder="例如：3"
              />
              <p className="text-sm text-muted-foreground">
                在项目周期的第几个月触发警告（从1开始）
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="warning-message">警告消息</Label>
              <Input
                id="warning-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="例如：第3个月应该完成需求分析"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="warning-enabled"
                checked={isEnabled}
                onCheckedChange={setIsEnabled}
              />
              <Label htmlFor="warning-enabled">启用此警告规则</Label>
            </div>
          </div>
          <div className="flex justify-end gap-2">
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

// 流程警告规则项组件
function FlowWarningItem({
  warning,
  flowId,
  subFlows,
  onUpdate
}: {
  warning: any
  flowId: string
  subFlows: SubFlow[]
  onUpdate: () => void
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [month, setMonth] = useState(warning.month)
  const [message, setMessage] = useState(warning.message)
  const [isEnabled, setIsEnabled] = useState(warning.isEnabled)
  const [targetProgress, setTargetProgress] = useState(
    warning.targetSubFlowId ? `subflow-${warning.targetSubFlowId}` :
    warning.targetBranchFlowId ? `branch-${warning.targetBranchFlowId}` :
    ''
  )
  const [isUpdating, setIsUpdating] = useState(false)

  // 扁平化所有进度选项
  const getProgressOptions = () => {
    const options: { value: string; label: string; type: 'subflow' | 'branch' }[] = []
    
    subFlows.forEach((subFlow) => {
      options.push({
        value: `subflow-${subFlow.id}`,
        label: subFlow.name,
        type: 'subflow'
      })
      
      if (subFlow.branchFlows) {
        const addBranches = (branches: BranchFlow[], prefix = '') => {
          branches.forEach((branch) => {
            options.push({
              value: `branch-${branch.id}`,
              label: `${prefix}${branch.name}`,
              type: 'branch'
            })
            if (branch.children && branch.children.length > 0) {
              addBranches(branch.children, `${prefix}  ${branch.name} > `)
            }
          })
        }
        addBranches(subFlow.branchFlows)
      }
    })
    
    return options
  }

  const progressOptions = getProgressOptions()

  const handleUpdate = async () => {
    setIsUpdating(true)
    try {
      const body: any = { month, message, isEnabled }
      
      if (targetProgress) {
        const [type, id] = targetProgress.split('-')
        if (type === 'subflow') {
          body.targetSubFlowId = id
        } else if (type === 'branch') {
          body.targetBranchFlowId = id
        }
      }

      const response = await fetch(`/api/flows/${flowId}/warnings/${warning.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      if (response.ok) {
        toast.success('警告规则已更新')
        setIsEditing(false)
        onUpdate()
      } else {
        toast.error('更新失败')
      }
    } catch (error) {
      toast.error('更新失败')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('确定要删除此警告规则吗？')) return

    try {
      const response = await fetch(`/api/flows/${flowId}/warnings/${warning.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('警告规则删除成功')
        onUpdate()
      } else {
        toast.error('删除失败')
      }
    } catch (error) {
      toast.error('删除失败')
    }
  }

  // 获取目标进度名称用于显示
  const getTargetProgressName = () => {
    if (warning.targetSubFlowId) {
      const subFlow = subFlows.find(sf => sf.id === warning.targetSubFlowId)
      return subFlow?.name || '未知'
    } else if (warning.targetBranchFlowId) {
      for (const subFlow of subFlows) {
        if (subFlow.branchFlows) {
          const findBranch = (branches: BranchFlow[]): string | null => {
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
          if (name) return name
        }
      }
      return '未知'
    }
    return null
  }

  const targetProgressName = getTargetProgressName()

  return (
    <div className="flex items-center justify-between p-3 bg-background rounded-md border">
      {isEditing ? (
        <div className="flex-1 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">第几个月</Label>
              <Input
                type="number"
                min="1"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                placeholder="月份"
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">应达到的进度</Label>
              <Select value={targetProgress} onValueChange={setTargetProgress}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="选择进度" />
                </SelectTrigger>
                <SelectContent>
                  {progressOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value} className="text-sm">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">警告消息</Label>
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="警告消息"
              className="h-8 text-sm"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Switch
                checked={isEnabled}
                onCheckedChange={setIsEnabled}
              />
              <span className="text-xs">启用</span>
            </div>
            <div className="flex gap-1">
              <Button size="sm" onClick={handleUpdate} disabled={isUpdating} className="h-8">
                {isUpdating ? '保存中' : '保存'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => {
                setIsEditing(false)
                setMonth(warning.month)
                setMessage(warning.message)
                setIsEnabled(warning.isEnabled)
                setTargetProgress(
                  warning.targetSubFlowId ? `subflow-${warning.targetSubFlowId}` :
                  warning.targetBranchFlowId ? `branch-${warning.targetBranchFlowId}` :
                  ''
                )
              }} className="h-8">
                取消
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3 flex-1">
            <div className={`flex items-center justify-center w-8 h-8 rounded ${isEnabled ? 'bg-amber-100 dark:bg-amber-900/20' : 'bg-muted'}`}>
              <AlertTriangle className={`h-4 w-4 ${isEnabled ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold">第 {warning.month} 个月</span>
                {targetProgressName && (
                  <>
                    <span className="text-xs text-muted-foreground">应至少达到</span>
                    <Badge variant="outline" className="text-xs">
                      {targetProgressName}
                    </Badge>
                  </>
                )}
                <Badge variant={warning.isEnabled ? 'default' : 'secondary'} className="text-xs">
                  {warning.isEnabled ? '已启用' : '已禁用'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{warning.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} className="h-8 w-8 p-0">
              <Edit className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleDelete} className="h-8 w-8 p-0 hover:text-destructive">
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

// 流程警告规则创建对话框
function FlowWarningDialog({ flowId, subFlows, onSuccess }: { flowId: string; subFlows: SubFlow[]; onSuccess: () => void }) {
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(1)
  const [message, setMessage] = useState('')
  const [isEnabled, setIsEnabled] = useState(true)
  const [targetProgress, setTargetProgress] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)

  // 扁平化所有进度选项（子流程和分支）
  const getProgressOptions = () => {
    const options: { value: string; label: string; type: 'subflow' | 'branch' }[] = []
    
    subFlows.forEach((subFlow) => {
      // 添加子流程选项
      options.push({
        value: `subflow-${subFlow.id}`,
        label: subFlow.name,
        type: 'subflow'
      })
      
      // 添加分支选项
      if (subFlow.branchFlows) {
        const addBranches = (branches: BranchFlow[], prefix = '') => {
          branches.forEach((branch) => {
            options.push({
              value: `branch-${branch.id}`,
              label: `${prefix}${branch.name}`,
              type: 'branch'
            })
            if (branch.children && branch.children.length > 0) {
              addBranches(branch.children, `${prefix}  ${branch.name} > `)
            }
          })
        }
        addBranches(subFlow.branchFlows)
      }
    })
    
    return options
  }

  const progressOptions = getProgressOptions()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || month < 1 || !targetProgress) {
      toast.error('请填写正确的月份、警告消息和目标进度')
      return
    }

    setIsLoading(true)
    try {
      // 解析选中的进度
      const [type, id] = targetProgress.split('-')
      const body: any = { month, message, isEnabled }
      
      if (type === 'subflow') {
        body.targetSubFlowId = id
      } else if (type === 'branch') {
        body.targetBranchFlowId = id
      }

      const response = await fetch(`/api/flows/${flowId}/warnings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      if (response.ok) {
        toast.success('警告规则创建成功')
        setMonth(1)
        setMessage('')
        setIsEnabled(true)
        setTargetProgress('')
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8">
          <Plus className="h-3.5 w-3.5 mr-1" />
          添加规则
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>添加警告规则</DialogTitle>
          <DialogDescription>
            设置项目周期中特定月份的进度警告
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="flow-warning-month">第几个月</Label>
              <Input
                id="flow-warning-month"
                type="number"
                min="1"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                placeholder="例如：3"
              />
              <p className="text-sm text-muted-foreground">
                在项目周期的第几个月触发警告（从1开始）
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="flow-warning-target">应达到的进度</Label>
              <Select value={targetProgress} onValueChange={setTargetProgress}>
                <SelectTrigger id="flow-warning-target">
                  <SelectValue placeholder="选择应该达到的进度" />
                </SelectTrigger>
                <SelectContent>
                  {progressOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                在该月份时，当前进度应该已达到或超过此节点
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="flow-warning-message">警告消息</Label>
              <Input
                id="flow-warning-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="例如：第3个月应该完成需求分析"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="flow-warning-enabled"
                checked={isEnabled}
                onCheckedChange={setIsEnabled}
              />
              <Label htmlFor="flow-warning-enabled">启用此警告规则</Label>
            </div>
          </div>
          <div className="flex justify-end gap-2">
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
