# 项目部署故障排除指南

## 常见错误及解决方案

### 错误 1: EIO 错误 (write EIO)

**错误信息:**
```
uncaughtException Error: write EIO
    errno: -4070,
    code: 'EIO',
    syscall: 'write'
```

**原因分析:**
EIO (Input/Output Error) 错误通常是由以下原因引起的：

1. **磁盘空间不足**（最常见）
   - Windows Server 2012 R2 至少需要 2GB 可用空间
   - 构建过程会产生大量临时文件

2. **磁盘权限问题**（最常见）
   - 当前用户对项目目录或临时目录没有写入权限
   - Windows Server 环境可能使用受限账户

3. **杀毒软件干扰**
   - 某些杀毒软件会阻止 Node.js 写入文件
   - 特别是实时扫描功能

4. **临时目录问题**
   - Windows 临时目录权限受限
   - 临时目录磁盘空间不足

5. **磁盘I/O问题**
   - 硬盘故障或性能问题
   - 磁盘碎片过多

---

## 解决方案（按优先级排序）

### 方案 1: 检查并释放磁盘空间 ⭐⭐⭐⭐⭐

**步骤:**
1. 检查磁盘空间
   ```cmd
   wmic logicaldisk get name,size,freespace
   ```

2. 确保至少有 2GB 可用空间

3. 如果空间不足，清理以下内容：
   - C:\Windows\Temp
   - C:\Users\<用户名>\AppData\Local\Temp
   - 回收站
   - 其他不必要的文件

---

### 方案 2: 修复磁盘权限问题 ⭐⭐⭐⭐⭐

**步骤:**

1. **以管理员身份运行部署脚本**
   - 右键点击 `deploy-with-pm2-v2.bat`
   - 选择"以管理员身份运行"

2. **设置项目目录权限**
   - 右键点击项目文件夹（如 `C:\project-flow-manager`）
   - 选择"属性"
   - 切换到"安全"标签
   - 点击"编辑"
   - 确保当前用户或 Users 组有以下权限：
     - ✅ 完全控制（Full Control）
   - 如果没有，点击"添加"，输入当前用户名，勾选"完全控制"
   - 点击"确定"保存

3. **递归应用到子目录**
   - 在权限设置中点击"高级"
   - 勾选"替换子容器和对象的所有者"
   - 勾选"替换所有子对象的权限项"
   - 点击"确定"并等待应用完成

4. **验证权限**
   ```cmd
   cd C:\project-flow-manager
   echo test > test.txt
   if %ERRORLEVEL% EQU 0 (
       echo 权限正常
       del test.txt
   ) else (
       echo 权限不足，需要修复
   )
   ```

---

### 方案 3: 临时禁用杀毒软件 ⭐⭐⭐⭐

**步骤:**

1. **临时禁用实时扫描**
   - 打开杀毒软件设置
   - 找到"实时保护"或"实时扫描"
   - 临时禁用（仅用于部署期间）

2. **添加排除规则（推荐）**
   - 在杀毒软件设置中找到"排除"或"白名单"
   - 添加项目目录到排除列表
   - 例如：`C:\project-flow-manager`
   - 添加以下文件类型到排除：
     - `.js`
     - `.ts`
     - `.json`
     - `.next`
     - `node_modules`

3. **重新运行部署脚本**

**注意:** 部署完成后记得重新启用杀毒软件保护！

---

### 方案 4: 使用自定义临时目录 ⭐⭐⭐⭐

**步骤:**

1. **创建临时目录**
   ```cmd
   cd C:\project-flow-manager
   mkdir temp
   ```

2. **设置环境变量**
   ```cmd
   set TEMP=C:\project-flow-manager\temp
   set TMP=C:\project-flow-manager\temp
   ```

3. **运行部署脚本**
   ```cmd
   deploy-with-pm2-v2.bat
   ```

**注意:** `deploy-with-pm2-v2.bat` 已自动包含此设置。

---

### 方案 5: 检查磁盘错误 ⭐⭐⭐

**步骤:**

1. **运行磁盘检查**
   ```cmd
   chkdsk C: /F
   ```

2. **重启计算机以运行检查**

3. **检查完成后重新部署**

---

### 方案 6: 手动构建（分步执行）⭐⭐⭐⭐⭐

如果自动脚本失败，可以手动分步执行，更容易定位问题：

```cmd
REM 1. 设置环境变量
set NODE_OPTIONS=--max-old-space-size=4096
set TEMP=C:\project-flow-manager\temp
set TMP=C:\project-flow-manager\temp
mkdir temp

REM 2. 清理旧文件
rmdir /s /q .next 2>nul
rmdir /s /q node_modules 2>nul

REM 3. 安装依赖
npm install

REM 4. 生成 Prisma Client
npm run db:generate

REM 5. 初始化数据库
npm run db:push

REM 6. 初始化管理员
npm run init:admin

REM 7. 构建（最可能失败的一步）
npm run build

REM 8. 如果构建成功，启动应用
pm2 start ecosystem.config.js
```

**如果某一步失败，请记录错误信息并查看对应解决方案。**

---

### 方案 7: 使用不同的磁盘位置 ⭐⭐⭐

**步骤:**

1. **将项目复制到另一个磁盘**
   - 例如：从 `C:\project-flow-manager` 复制到 `D:\project-flow-manager`
   - 确保目标磁盘有足够空间（至少 2GB）
   - 确保目标磁盘没有权限问题

2. **在新位置运行部署脚本**
   ```cmd
   cd D:\project-flow-manager
   deploy-with-pm2-v2.bat
   ```

---

### 方案 8: 增加 Node.js 内存限制 ⭐⭐

**步骤:**

1. **设置环境变量**
   ```cmd
   set NODE_OPTIONS=--max-old-space-size=4096
   ```

2. **运行构建**
   ```cmd
   npm run build
   ```

**注意:** `deploy-with-pm2-v2.bat` 已自动包含此设置。

---

## 诊断信息收集

如果以上方案都无效，请收集以下信息以便进一步诊断：

```cmd
REM 创建诊断文件
echo === 系统信息 === > diagnostics.txt
echo. >> diagnostics.txt
echo 操作系统: >> diagnostics.txt
systeminfo | findstr /B /C:"OS Name" /C:"OS Version" >> diagnostics.txt
echo. >> diagnostics.txt

echo Node.js 版本: >> diagnostics.txt
node --version >> diagnostics.txt
echo. >> diagnostics.txt

echo npm 版本: >> diagnostics.txt
npm --version >> diagnostics.txt
echo. >> diagnostics.txt

echo PM2 版本: >> diagnostics.txt
pm2 --version >> diagnostics.txt
echo. >> diagnostics.txt

echo 磁盘信息: >> diagnostics.txt
wmic logicaldisk get name,size,freespace >> diagnostics.txt
echo. >> diagnostics.txt

echo 当前目录: >> diagnostics.txt
cd >> diagnostics.txt
echo. >> diagnostics.txt

echo 当前用户: >> diagnostics.txt
whoami >> diagnostics.txt
echo. >> diagnostics.txt

echo 项目目录权限: >> diagnostics.txt
icacls . >> diagnostics.txt
echo. >> diagnostics.txt

echo 临时目录: >> diagnostics.txt
echo TEMP=%TEMP% >> diagnostics.txt
echo TMP=%TMP% >> diagnostics.txt
echo. >> diagnostics.txt

echo Node.js 配置: >> diagnostics.txt
echo NODE_OPTIONS=%NODE_OPTIONS% >> diagnostics.txt
echo. >> diagnostics.txt

echo === 完成诊断 === >> diagnostics.txt

echo 诊断信息已保存到: diagnostics.txt
```

---

## 快速检查清单

在部署前，请确认：

- [ ] 至少 2GB 磁盘可用空间
- [ ] 当前用户对项目目录有完全控制权限
- [ ] 以管理员身份运行脚本
- [ ] Node.js 18 或更高版本
- [ ] npm 和 PM2 已正确安装
- [ ] 杀毒软件已添加项目目录到排除列表
- [ ] 临时目录有足够的权限和空间

---

## 联系支持

如果以上方案都无法解决问题，请提供：

1. 完整的错误信息
2. `diagnostics.txt` 的内容
3. 部署日志（`logs\pm2-error.log` 和 `logs\pm2-out.log`）
4. 您使用的部署脚本名称
5. 您的服务器配置（操作系统、CPU、内存、磁盘空间）

---

## 附加提示

### 提示 1: 使用 SSD
如果可能，将项目部署在 SSD 上可以显著提高构建速度并减少 I/O 错误。

### 提示 2: 使用 PowerShell
批处理脚本在某些情况下可能有兼容性问题。如果 `.bat` 脚本失败，尝试使用 PowerShell 版本：
```powershell
.\deploy-with-pm2-v2.ps1
```

### 提示 3: 清理定期清理
定期清理以下目录可以避免空间不足问题：
- `C:\project-flow-manager\.next`
- `C:\project-flow-manager\temp`
- `C:\Windows\Temp`
- `%TEMP%`

### 提示 4: 监控资源
在构建过程中，可以打开任务管理器监控：
- CPU 使用率
- 内存使用率
- 磁盘活动
- 网络活动

如果某个资源使用率持续 100%，可能是瓶颈所在。

---

**最后更新时间:** 2025-02-06
