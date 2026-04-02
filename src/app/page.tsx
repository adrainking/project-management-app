'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'

interface User {
  id: string
  username: string
  role: 'REPRESENTATIVE' | 'MANAGER' | 'ADMIN'
}

export default function AuthPage() {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  // Force recompile after cache cleanup - fixed preview panel issue

  // 登录表单状态
  const [loginUsername, setLoginUsername] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // 注册表单状态
  const [registerUsername, setRegisterUsername] = useState('')
  const [registerPassword, setRegisterPassword] = useState('')
  const [registerRole, setRegisterRole] = useState<'REPRESENTATIVE' | 'MANAGER' | 'ADMIN'>('REPRESENTATIVE')
  const [registrationCode, setRegistrationCode] = useState('')

  // 检查登录状态
  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/me')
      if (response.ok) {
        const data = await response.json()
        const user = data.user as User
        // 根据角色跳转
        if (user.role === 'ADMIN') {
          router.push('/admin')
        } else {
          router.push('/client')
        }
      }
    } catch (error) {
      // 未登录，显示登录页面
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword
        })
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('登录成功')
        const user = data.user as User
        // 根据角色跳转
        if (user.role === 'ADMIN') {
          router.push('/admin')
        } else {
          router.push('/client')
        }
      } else {
        toast.error(data.error || '登录失败')
      }
    } catch (error) {
      toast.error('登录失败，请稍后重试')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log('注册表单提交')
    console.log('registerUsername:', registerUsername)
    console.log('registerPassword:', registerPassword)
    console.log('registerRole:', registerRole)
    console.log('registrationCode:', registrationCode)
    
    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: registerUsername,
          password: registerPassword,
          role: registerRole,
          registrationCode
        })
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('注册成功')
        const user = data.user as User
        // 根据角色跳转
        if (user.role === 'ADMIN') {
          router.push('/admin')
        } else {
          router.push('/client')
        }
      } else {
        toast.error(data.error || '注册失败')
      }
    } catch (error) {
      console.error('注册错误:', error)
      toast.error('注册失败，请稍后重试')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            膀胱癌光动力项目管理
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            高效管理您的项目流程进度
          </p>
        </div>

        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle>欢迎</CardTitle>
            <CardDescription>请登录或注册以继续</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger 
                  value="login" 
                  onClick={() => console.log('点击登录标签')}
                >
                  登录
                </TabsTrigger>
                <TabsTrigger 
                  value="register"
                  onClick={() => console.log('点击注册标签')}
                >
                  注册
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-username">用户名</Label>
                    <Input
                      id="login-username"
                      type="text"
                      placeholder="请输入用户名"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">密码</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="请输入密码"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? '登录中...' : '登录'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-username">用户名</Label>
                    <Input
                      id="register-username"
                      type="text"
                      placeholder="请输入用户名"
                      value={registerUsername}
                      onChange={(e) => setRegisterUsername(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-password">密码</Label>
                    <Input
                      id="register-password"
                      type="password"
                      placeholder="请输入密码（至少6位）"
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="registration-code">注册码</Label>
                    <Input
                      id="registration-code"
                      type="text"
                      placeholder="请输入注册码（请联系管理员获取）"
                      value={registrationCode}
                      onChange={(e) => setRegistrationCode(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-role">身份</Label>
                    <Select value={registerRole} onValueChange={(value) => setRegisterRole(value as any)}>
                      <SelectTrigger id="register-role">
                        <SelectValue placeholder="选择您的身份" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="REPRESENTATIVE">代表</SelectItem>
                        <SelectItem value="MANAGER">负责人</SelectItem>
                        <SelectItem value="ADMIN">管理员</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={isLoading}
                    onClick={() => console.log('注册按钮被点击')}
                  >
                    {isLoading ? '注册中...' : '注册'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
