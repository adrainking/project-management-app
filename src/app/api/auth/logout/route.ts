import { NextResponse } from 'next/server'
import { clearSession } from '@/lib/auth'

export async function POST() {
  try {
    await clearSession()
    return NextResponse.json({ message: '退出登录成功' })
  } catch (error) {
    console.error('退出登录失败:', error)
    return NextResponse.json(
      { error: '退出登录失败，请稍后重试' },
      { status: 500 }
    )
  }
}
