/**
 * 初始化默认管理员账户脚本
 *
 * 运行方式：
 * node src/scripts/init-admin.js
 */

/* eslint-disable @typescript-eslint/no-require-imports */

const { PrismaClient } = require('@prisma/client')

// 使用与 src/lib/auth.ts 相同的哈希算法
function hashPassword(password) {
  return Buffer.from(password + 'salt').toString('base64')
}

async function initAdmin() {
  let db
  try {
    console.log('=== 初始化默认管理员账户 ===\n')

    // 初始化 Prisma 客户端
    db = new PrismaClient()

    // 检查是否已存在admin用户
    const existingAdmin = await db.user.findUnique({
      where: { username: 'admin' }
    })

    if (existingAdmin) {
      console.log('⚠️  默认管理员账户已存在')
      console.log(`   用户名: ${existingAdmin.username}`)
      console.log(`   角色: ${existingAdmin.role}`)
      console.log('\n✅ 初始化完成')
      return
    }

    // 创建默认管理员
    console.log('📝 正在创建默认管理员账户...')
    const hashedPassword = hashPassword('admin123')
    const admin = await db.user.create({
      data: {
        username: 'admin',
        password: hashedPassword,
        role: 'ADMIN'
      }
    })

    console.log('✅ 默认管理员账户创建成功')
    console.log(`   用户名: ${admin.username}`)
    console.log(`   密码: admin123 (请尽快修改！)`)

    // 初始化注册码配置
    console.log('\n📝 正在初始化注册码配置...')
    await db.systemConfig.upsert({
      where: { key: 'registration_code' },
      update: {},
      create: {
        key: 'registration_code',
        value: '',
        description: '用户注册时需要填写的注册码'
      }
    })

    console.log('✅ 注册码配置初始化完成')
    console.log('   当前状态: 未设置（注册功能关闭）')

    console.log('\n=== 初始化完成 ===\n')
    console.log('📌 重要提示:')
    console.log('   1. 请立即使用 admin/admin123 登录')
    console.log('   2. 登录后请尽快修改默认密码')
    console.log('   3. 进入"系统设置"配置注册码以开放用户注册\n')

    process.exit(0)
  } catch (error) {
    console.error('\n❌ 初始化失败:', error)
    process.exit(1)
  } finally {
    if (db) {
      await db.$disconnect()
    }
  }
}

// 运行初始化
initAdmin()
