const { PrismaClient } = require('@prisma/client');

const db = new PrismaClient();

async function checkAdmin() {
  try {
    console.log('正在检查管理员账户...\n');

    const admin = await db.user.findUnique({
      where: { username: 'admin' }
    });

    if (admin) {
      console.log('✅ 管理员账户存在');
      console.log('   用户名:', admin.username);
      console.log('   角色:', admin.role);
      console.log('   密码哈希:', admin.password.substring(0, 20) + '...');
    } else {
      console.log('❌ 管理员账户不存在！');
      console.log('   请运行: npm run init:admin');
    }

    await db.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ 查询失败:', error.message);
    await db.$disconnect();
    process.exit(1);
  }
}

checkAdmin();
