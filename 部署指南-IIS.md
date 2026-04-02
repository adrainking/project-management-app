# Project Flow Manager - IIS 部署指南

## 🚨 关键问题已修复

**问题：** 通过 IIS 反向代理访问时，登录后 401 错误

**原因：** 生产环境下 Cookie 的 `secure` 标志为 `true`，只能通过 HTTPS 传输，但使用 HTTP 访问时 Cookie 被浏览器拒绝

**已修复：** 修改了 `/src/lib/auth.ts`，Cookie 的 `secure` 标志现在由 `USE_HTTPS` 环境变量控制

---

## 📋 部署步骤

### 步骤 1：配置环境变量

在项目根目录创建 `.env` 文件：

```bash
# 数据库配置
DATABASE_URL=file:./db/custom.db

# HTTP/HTTPS 配置
# 如果使用 HTTP，留空或不设置
# 如果使用 HTTPS，设置为 true
USE_HTTPS=

# 应用配置
NODE_ENV=production
```

**⚠️ 重要：**
- **HTTP 环境**：`USE_HTTPS=` 留空或不设置
- **HTTPS 环境**：`USE_HTTPS=true`

---

### 步骤 2：配置 IIS 反向代理

#### 2.1 安装和配置 ARR 模块

1. **安装 Application Request Routing (ARR)**
   - 下载：https://www.iis.net/downloads/microsoft/application-request-routing
   - 安装 ARR v3.0

2. **启用 ARR 代理**
   - 打开 IIS 管理器
   - 点击根节点（服务器名称）
   - 双击"Application Request Routing Cache"
   - 点击"Server Proxy Settings..."
   - 勾选"Enable proxy"
   - 点击"Apply"

---

### 步骤 3：配置 IIS 站点

#### 3.1 创建站点

1. 在 IIS 管理器中，选择"网站"
2. 右键 → "添加网站"
3. 配置：
   - **网站名称**：project-flow-manager
   - **物理路径**：`C:\project-flow-manager`（您的项目路径）
   - **端口**：80（或 HTTPS 443）
   - **主机名**：flowaaaa.com（或您的域名）

---

### 步骤 4：部署 web.config

将 `/public/web.config` 文件复制到站点根目录（或确认已在 `public/` 目录中）

**web.config 内容：**

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <!-- 1. 静态文件不重写 -->
        <rule name="StaticFiles" stopProcessing="true">
          <match url="(.+)\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|json|map|webp)" />
          <action type="None" />
        </rule>

        <!-- 2. Next.js 构建文件不重写 -->
        <rule name="NextJSFiles" stopProcessing="true">
          <match url="^_next/(.*)" />
          <action type="None" />
        </rule>

        <!-- 3. 其他所有请求代理到 Next.js -->
        <rule name="ReverseProxyInboundRule1" stopProcessing="true">
          <match url="(.*)" />
          <action type="Rewrite" url="http://localhost:3000/{R:1}" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

---

### 步骤 5：使用 PM2 启动应用

#### 5.1 构建项目

```cmd
cd C:\project-flow-manager

# 安装依赖
bun install

# 生成 Prisma Client
bun run db:generate

# 推送数据库结构
bun run db:push

# 初始化管理员账户（首次部署）
bun run init:admin

# 构建项目
bun run build
```

#### 5.2 使用 PM2 启动

```cmd
# 停止旧进程（如果有）
pm2 stop project-flow-manager
pm2 delete project-flow-manager

# 启动应用
pm2 start ecosystem.config.js

# 查看状态
pm2 status

# 查看日志
pm2 logs project-flow-manager
```

---

## 🔍 验证部署

### 1. 检查 PM2 状态

```cmd
pm2 status
```

应该显示：
```
online| project-flow-manager | 0 | ... | fork | 3000 | ...
```

### 2. 测试本地访问

在服务器浏览器访问：`http://localhost:3000`

应该能看到登录页面。

### 3. 测试 IIS 代理访问

在浏览器访问：`http://flowaaaa.com`（或您的域名）

应该能看到登录页面。

### 4. 测试登录功能

- **默认管理员账户：**
  - 用户名：`admin`
  - 密码：`admin123`

登录后应该能进入系统，不应该再出现 401 错误。

---

## 🧪 调试工具

### 查看浏览器 Cookie

1. 按 F12 打开开发者工具
2. 切换到"Application"标签
3. 左侧找到"Cookies" → 选择您的域名
4. 应该能看到名为 `session` 的 Cookie

### 查看 Cookie 内容

```javascript
// 在浏览器控制台执行
document.cookie
```

应该看到类似：
```
session=eyJpZCI6IjEiLCJ1c2VybmFtZSI6ImFkbWluIiwicm9sZSI6IkFETUlOIn0=
```

### 测试 API 端点

```bash
# 测试 /api/auth/me（登录后）
curl -v http://flowaaaa.com/api/auth/me

# 应该返回：
# {
#   "user": {
#     "id": "1",
#     "username": "admin",
#     "role": "ADMIN"
#   }
# }
```

---

## 🐛 常见问题

### 问题 1：登录后仍然 401

**检查清单：**

1. **Cookie 是否存在？**
   ```bash
   # 在浏览器控制台执行
   document.cookie
   ```
   如果没有 Cookie，检查：
   - 是否正确登录
   - Cookie 是否被浏览器阻止

2. **Cookie 的 Secure 标志**
   - 打开开发者工具 → Application → Cookies
   - 查看 `session` Cookie 的"Secure"列
   - 如果是 HTTP 环境，应该是 false
   - 如果是 true，说明 `USE_HTTPS` 配置错误

3. **环境变量配置**
   - 检查 `.env` 文件中的 `USE_HTTPS` 是否正确
   - HTTP 环境：留空或不设置
   - HTTPS 环境：设置为 `true`

4. **重启 PM2**
   ```cmd
   pm2 restart project-flow-manager
   ```

---

### 问题 2：IIS 配置错误

#### 错误：不能在此路径中使用此配置节

**原因：** IIS 父级别锁定了 `<allowedServerVariables>` 配置节

**解决方案：**

使用我们提供的简化版 `web.config`（不使用 `<allowedServerVariables>`），或者解锁配置节：

```cmd
# 以管理员身份运行命令提示符
appcmd unlock config -section:system.webServer/rewrite
appcmd unlock config -section:system.webServer/rewrite/allowedServerVariables
iisreset
```

---

### 问题 3：ARR 代理未启用

**错误：** CGI 应用程序未返回一组有效的 HTTP 头

**解决方案：**

1. 打开 IIS 管理器
2. 点击根节点（服务器名称）
3. 双击"Application Request Routing Cache"
4. 点击"Server Proxy Settings..."
5. 勾选"Enable proxy"
6. 点击"Apply"

---

### 问题 4：静态资源 404

**检查 `web.config` 中的规则顺序：**

确保静态文件规则在最前面：

```xml
<rules>
  <!-- 1. 静态文件规则必须在第一位 -->
  <rule name="StaticFiles" stopProcessing="true">
    ...
  </rule>

  <!-- 2. Next.js 构建文件 -->
  <rule name="NextJSFiles" stopProcessing="true">
    ...
  </rule>

  <!-- 3. 其他代理规则 -->
  ...
</rules>
```

---

## 🚀 HTTPS 配置（可选但推荐）

### 使用 HTTPS 的步骤

1. **配置 SSL 证书**
   - 购买或申请 SSL 证书
   - 在 IIS 中绑定证书到 443 端口

2. **修改环境变量**

   在 `.env` 文件中：
   ```bash
   USE_HTTPS=true
   ```

3. **强制 HTTPS 重定向**

   在 `web.config` 中添加：
   ```xml
   <rule name="HTTP to HTTPS redirect" stopProcessing="true">
     <match url="(.*)" />
     <conditions>
       <add input="{HTTPS}" pattern="off" ignoreCase="true" />
     </conditions>
     <action type="Redirect" url="https://{HTTP_HOST}/{R:1}" redirectType="Permanent" />
   </rule>
   ```

4. **重启应用**

   ```cmd
   pm2 restart project-flow-manager
   ```

---

## 📝 管理命令

### PM2 常用命令

```cmd
# 查看状态
pm2 status

# 查看日志
pm2 logs project-flow-manager

# 查看详细信息
pm2 info project-flow-manager

# 重启应用
pm2 restart project-flow-manager

# 停止应用
pm2 stop project-flow-manager

# 删除应用
pm2 delete project-flow-manager

# 设置开机自启
pm2 startup
pm2 save
```

### 数据库管理

```cmd
# 生成 Prisma Client
bun run db:generate

# 推送数据库结构
bun run db:push

# 重置数据库（⚠️ 会删除所有数据）
bun run db:reset

# 初始化管理员账户
bun run init:admin
```

---

## 🔐 安全建议

1. **立即修改默认密码**
   - 登录后立即修改 admin 账户密码

2. **使用 HTTPS**
   - 生产环境强烈建议使用 HTTPS

3. **定期备份数据库**
   - 备份 `db/custom.db` 文件

4. **设置防火墙规则**
   - 限制访问来源 IP
   - 只开放必要的端口（80, 443）

5. **定期更新依赖**
   ```cmd
   bun update
   ```

---

## 📞 获取帮助

如果遇到问题：

1. 查看日志：`pm2 logs project-flow-manager`
2. 检查 Cookie 配置（F12 开发者工具）
3. 测试 API 端点：`curl -v http://flowaaaa.com/api/auth/me`
4. 查看 IIS 日志：`C:\inetpub\logs\LogFiles`

---

## ✅ 部署检查清单

- [ ] ARR 代理已启用
- [ ] `.env` 文件已配置
- [ ] `USE_HTTPS` 环境变量已正确设置
- [ ] `web.config` 已部署
- [ ] 数据库已初始化
- [ ] 管理员账户已创建
- [ ] PM2 应用已启动并运行
- [ ] 本地访问 `localhost:3000` 正常
- [ ] 外网访问 `flowaaaa.com` 正常
- [ ] 登录功能正常
- [ ] Cookie 正常设置
- [ ] `/api/auth/me` 返回正确用户信息

---

**部署完成后，请立即修改默认管理员密码！**
