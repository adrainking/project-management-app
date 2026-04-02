const { PrismaClient } = require('@prisma/client');

// 使用与 src/lib/auth.ts 相同的哈希算法
function hashPassword(password) {
  return Buffer.from(password + 'salt').toString('base64');
}

async function initAdmin() {
  let db;
  try {
    console.log('=== 初始化默认管理员账户 ===\n');

    db = new PrismaClient();

    // 删除旧的管理员账户（如果存在）
    console.log('检查旧的管理员账户...');
    const existingAdmin = await db.user.findUnique({
      where: { username: 'admin' }
    });

    if (existingAdmin) {
      console.log('发现旧的管理员账户，正在删除...');
      await db.user.delete({ where: { username: 'admin' } });
      console.log('已删除旧的管理员账户\n');
    }

    // 创建新的管理员账户
    console.log('正在创建新的管理员账户...');
    const hashedPassword = hashPassword('admin123');
    const admin = await db.user.create({
      data: {
        username: 'admin',
        password: hashedPassword,
        role: 'ADMIN'
      }
    });

    console.log('✅ 管理员账户创建成功');
    console.log('   用户名:', admin.username);
    console.log('   密码: admin123');
    console.log('   角色:', admin.role);
    console.log('   密码哈希:', admin.password);
    console.log('   预期哈希:', hashedPassword, '\n');

    // 初始化注册码配置
    console.log('正在初始化注册码配置...');
    await db.systemConfig.upsert({
      where: { key: 'registration_code' },
      update: {},
      create: {
        key: 'registration_code',
        value: '',
        description: '用户注册时需要填写的注册码'
      }
    });
    console.log('✅ 注册码配置初始化完成\n');

    console.log('=== 初始化完成 ===\n');
    console.log('📌 重要提示:');
    console.log('   1. 请立即使用 admin/admin123 登录');
    console.log('   2. 登录后请尽快修改默认密码\n');

    await db.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ 初始化失败:', error.message);
    console.error('\n详细错误信息:', error);
    if (db) {
      await db.$disconnect();
    }
    process.exit(1);
  }
}

initAdmin();
