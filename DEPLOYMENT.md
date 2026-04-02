# Project Flow Manager - 部署说明

## 📦 推荐部署方式（Windows Server 2012 R2）

由于 Windows Server 2012 R2 对批处理脚本的限制，推荐使用 **PowerShell 脚本**进行部署。

---

## 🚀 方式 1：使用 PowerShell 脚本（推荐）

### 步骤 1：启用 PowerShell 脚本执行（如果未启用）

以管理员身份打开 PowerShell，运行：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 步骤 2：运行部署脚本

```powershell
cd C:\project-flow-manager
.\deploy-simple.ps1
```

这个脚本会自动完成：
1. ✅ 检查 Node.js、npm、PM2
2. ✅ 安装依赖
3. ✅ 生成 Prisma Client
4. ✅ 初始化数据库
5. ✅ 初始化管理员账户
6. ✅ 构建项目
7. ✅ 使用 PM2 启动应用

---

## 🛠️ 方式 2：分步部署（如果 PowerShell 脚本有问题）

### 步骤 1：构建项目

运行批处理脚本：

```cmd
cd C:\project-flow-manager
deploy-simple.bat
```

这个脚本会完成构建，但不会启动应用。

### 步骤 2：启动应用

**选项 A**：使用启动脚本
```cmd
start-app.bat
```

**选项 B**：使用 PowerShell 脚本
```powershell
.\deploy-simple.ps1
```

**选项 C**：手动启动
```cmd
pm2 stop project-flow-manager
pm2 delete project-flow-manager
pm2 start ecosystem.config.js
pm2 status
```

---

## 📋 验证部署

### 检查应用状态

```cmd
pm2 status
```

应该显示类似：
```
online| project-flow-manager | 0 | ... | fork | 3000 | ...
```

### 查看日志

```cmd
pm2 logs --lines 50
```

### 访问应用

打开浏览器访问：http://localhost:3000

默认登录信息：
- 用户名：`admin`
- 密码：`admin123`

**⚠️ 重要：部署后请立即修改默认密码！**

---

## 🛑 管理应用

### 停止应用

```cmd
pm2 stop project-flow-manager
```

### 重启应用

```cmd
pm2 restart project-flow-manager
```

### 删除应用

```cmd
pm2 stop project-flow-manager
pm2 delete project-flow-manager
```

### 设置开机自启

```cmd
pm2 startup
pm2 save
```

---

## 🔧 故障排查

### 问题 1：PowerShell 脚本无法运行

**错误信息**：`无法加载文件 deploy-simple.ps1，因为在此系统上禁止运行脚本`

**解决方案**：
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 问题 2：PM2 命令找不到

**解决方案**：
```cmd
npm install -g pm2
```

### 问题 3：构建失败

**可能原因**：
1. 磁盘空间不足（需要至少 2GB）
2. 权限问题
3. 防病毒软件干扰

**解决方案**：
1. 确保至少有 2GB 可用磁盘空间
2. 检查项目目录权限（当前用户需要完全控制权限）
3. 临时禁用防病毒软件或将项目目录添加到排除列表

### 问题 4：应用启动失败

**检查日志**：
```cmd
pm2 logs project-flow-manager
```

**常见问题**：
- 数据库文件权限问题
- 端口 3000 被占用
- 环境变量问题

---

## 📞 获取帮助

如果遇到其他问题，请：
1. 查看日志：`pm2 logs project-flow-manager`
2. 检查系统信息：`pm2 info project-flow-manager`
3. 联系技术支持

---

## 📝 更新部署

### 更新代码后重新部署

```cmd
cd C:\project-flow-manager

# 1. 拉取最新代码（如果是 Git 仓库）
git pull

# 2. 重新构建
deploy-simple.bat

# 3. 重启应用
pm2 restart project-flow-manager
```

---

## 🔐 安全建议

1. **立即修改默认密码**
2. 定期备份 `db` 目录
3. 设置防火墙规则，限制访问来源
4. 使用 HTTPS（配置反向代理）
5. 定期更新依赖包
