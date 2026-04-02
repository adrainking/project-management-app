import { db } from '../lib/db'

// 密码加密（简单实现，与auth.ts一致）
async function hashPassword(password: string): Promise<string> {
  return Buffer.from(password + 'salt').toString('base64')
}

async function resetAdminPassword() {
  try {
    // 查找admin用户
    const admin = await db.user.findUnique({
      where: { username: 'admin' }
    })

    if (!admin) {
      console.log('admin用户不存在，正在创建...')
      const hashedPassword = await hashPassword('admin123')
      const newAdmin = await db.user.create({
        username: 'admin',
        password: hashedPassword,
        role: 'ADMIN'
      })
      console.log('admin用户创建成功！用户名: admin, 密码: admin123')
      console.log('用户ID:', newAdmin.id)
    } else {
      console.log('admin用户已存在，正在重置密码...')
      const hashedPassword = await hashPassword('admin123')
      await db.user.update({
        where: { id: admin.id },
        data: { password: hashedPassword }
      })
      console.log('admin密码已重置为：admin123')
      console.log('用户ID:', admin.id)
    }

    process.exit(0)
  } catch (error) {
    console.error('操作失败:', error)
    process.exit(1)
  }
}

resetAdminPassword()
