# 设备图纸管理系统

一个功能完善的全栈设备图纸管理 Web 应用，支持图纸上传、存储、分类、检索、版本控制和权限管理。

## 技术栈

### 后端
- **运行时**: Node.js + Express 5
- **语言**: TypeScript
- **数据库**: PostgreSQL + Prisma ORM
- **认证**: JWT + bcrypt
- **文件上传**: Multer（按日期分类存储）
- **安全**: Helmet、express-rate-limit、CORS
- **性能**: compression 中间件、数据库索引优化
- **测试**: Vitest + Supertest

### 前端
- **框架**: React 19 + Vite
- **语言**: TypeScript
- **样式**: Tailwind CSS v4
- **路由**: React Router v7
- **HTTP 客户端**: Axios
- **测试**: Vitest + Testing Library

## 功能特性

- **多格式上传**: 支持 DWG、DXF、PDF、JPG、PNG、TIFF
- **版本控制**: 自动版本号递增，完整历史记录，版本回溯下载
- **多维度检索**: 精确匹配 + 模糊关键词搜索 + 分类过滤 + 分页排序
- **角色权限**: 管理员（全部权限）、工程师（上传/编辑/查看）、查看者（仅查看）
- **在线预览**: 图片和 PDF 直接预览，CAD 文件提供下载
- **分类管理**: 支持层级分类体系
- **用户管理**: 用户 CRUD + 角色分配

---

## 快速开始（一键初始化）

> 如果你已经安装了 PostgreSQL，可以直接运行一键初始化脚本：

```powershell
# 使用默认配置（postgres 密码为 postgres）
.\init.ps1

# 自定义 PostgreSQL 密码
.\init.ps1 -DbPassword "你的密码"

# 完全自定义
.\init.ps1 -DbPassword "你的密码" -AdminEmail "admin@company.com" -AdminUsername "admin" -AdminPassword "SecureP@ss1"
```

脚本将自动完成以下操作：
1. ✅ 检查 PostgreSQL 服务状态
2. ✅ 创建 `drawing_management` 数据库
3. ✅ 生成后端 `.env` 配置文件（含随机 JWT 密钥）
4. ✅ 安装后端依赖
5. ✅ 生成 Prisma 客户端并同步数据库表结构
6. ✅ 插入初始管理员账户和默认分类
7. ✅ 安装前端依赖
8. ✅ 生成前端 `.env` 配置文件

初始化完成后，分别启动前后端即可使用：

```powershell
# 终端 1 - 启动后端
cd server
npm run dev

# 终端 2 - 启动前端
cd client
npm run dev
```

---

## 手动安装指南

如果一键脚本不适用，或你想了解每一步的细节，请按以下步骤操作。

### 前置条件

| 软件 | 最低版本 | 说明 |
|------|---------|------|
| Node.js | 18+ | 推荐使用 LTS 版本 |
| PostgreSQL | 14+ | 数据库服务 |
| npm | 9+ | 随 Node.js 安装 |

---

### 第一步：安装并配置 PostgreSQL

#### Windows 安装 PostgreSQL

1. **下载 PostgreSQL**

   访问 [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/) 下载安装程序，或使用包管理器：

   ```powershell
   # 使用 Chocolatey 安装
   choco install postgresql

   # 或使用 winget 安装
   winget install PostgreSQL.PostgreSQL
   ```

2. **安装过程中的关键设置**

   - 设置 **超级用户（postgres）密码**：请牢记此密码，后续配置需要使用
   - 端口保持默认：**5432**
   - 区域设置：默认即可

3. **验证安装**

   打开命令行，运行：

   ```powershell
   psql --version
   ```

   应输出类似 `psql (PostgreSQL) 16.x`。

4. **将 PostgreSQL 添加到 PATH（如果未自动添加）**

   ```powershell
   # 默认安装路径，根据实际版本调整
   $env:Path += ";C:\Program Files\PostgreSQL\16\bin"
   ```

   如需永久添加，在系统环境变量中添加上述路径。

#### 创建数据库

使用 `psql` 命令行工具创建数据库：

```powershell
# 以 postgres 用户登录
psql -U postgres

# 在 psql 交互界面中执行：
CREATE DATABASE drawing_management;

# 验证数据库已创建
\l

# 退出
\q
```

或者使用 pgAdmin 图形界面：
1. 打开 pgAdmin（随 PostgreSQL 一起安装）
2. 连接到本地 PostgreSQL 服务器
3. 右键 "Databases" → "Create" → "Database"
4. 输入数据库名称 `drawing_management`，点击 "Save"

#### 验证数据库连接

```powershell
psql -U postgres -d drawing_management -c "SELECT 1;"
```

如果返回 `1` 的查询结果，说明连接成功。

---

### 第二步：配置后端环境变量

1. **进入后端目录**

   ```powershell
   cd server
   ```

2. **创建环境变量文件**

   ```powershell
   copy .env.example .env
   ```

3. **编辑 `server/.env` 文件**

   使用文本编辑器打开 `.env` 文件，根据你的实际配置修改以下内容：

   ```env
   # 服务端口
   PORT=3000

   # 前端地址（用于 CORS 跨域配置）
   FRONTEND_URL=http://localhost:5173

   # PostgreSQL 数据库连接字符串
   # 格式：postgresql://<用户名>:<密码>@<主机>:<端口>/<数据库名>?schema=public
   # 将 <密码> 替换为你安装 PostgreSQL 时设置的 postgres 用户密码
   DATABASE_URL="postgresql://postgres:你的密码@localhost:5432/drawing_management?schema=public"

   # JWT 密钥（用于用户认证令牌签名）
   # 生产环境务必更换为随机长字符串！
   JWT_SECRET="your-secret-key-change-in-production"

   # 文件上传目录
   UPLOAD_DIR=./uploads

   # 最大文件上传大小（字节），默认 50MB
   MAX_FILE_SIZE=52428800
   ```

4. **关键配置说明**

   | 变量 | 必须修改 | 说明 |
   |------|---------|------|
   | `DATABASE_URL` | **是** | 将 `你的密码` 替换为 PostgreSQL 的 postgres 用户密码 |
   | `JWT_SECRET` | 建议修改 | 生产环境必须使用随机长字符串，开发环境可保持默认 |
   | `PORT` | 否 | 默认 3000，如有冲突可修改 |
   | `FRONTEND_URL` | 否 | 默认指向 Vite 开发服务器地址 |

   **生成安全的 JWT_SECRET（可选）：**

   ```powershell
   # 使用 Node.js 生成随机密钥
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

---

### 第三步：配置前端环境变量

1. **进入前端目录**

   ```powershell
   cd client
   ```

2. **创建环境变量文件**

   ```powershell
   copy .env.example .env
   ```

3. **编辑 `client/.env` 文件**

   ```env
   # 后端 API 地址
   VITE_API_BASE_URL=http://localhost:3000/api
   ```

   如果后端端口不是 3000，需要相应修改此地址。

---

### 第四步：安装依赖并初始化数据库

1. **安装后端依赖**

   ```powershell
   cd server
   npm install
   ```

2. **生成 Prisma 客户端**

   ```powershell
   npx prisma generate
   ```

3. **同步数据库结构**

   ```powershell
   # 方式一：使用 db push（开发环境推荐，直接同步 schema 到数据库）
   npm run db:push

   # 方式二：使用 migrate（正式环境推荐，生成迁移文件）
   npm run db:migrate
   ```

   执行成功后，数据库中将自动创建以下表：
   - `users` — 用户表
   - `categories` — 分类表
   - `drawings` — 图纸表
   - `drawing_versions` — 图纸版本表

4. **验证数据库表已创建**

   ```powershell
   psql -U postgres -d drawing_management -c "\dt"
   ```

   应输出 4 张表的信息。

5. **安装前端依赖**

   ```powershell
   cd ..\client
   npm install
   ```

---

### 第五步：创建初始管理员账户

由于注册接口需要管理员权限（鸡生蛋问题），首次启动时需要手动在数据库中插入管理员账户。

1. **使用 Node.js 生成密码哈希**

   ```powershell
   cd server
   node -e "const bcrypt = require('bcrypt'); bcrypt.hash('admin123', 10).then(h => console.log(h))"
   ```

   复制输出的哈希值（类似 `$2b$10$xxxx...`）。

2. **插入管理员记录**

   ```powershell
   psql -U postgres -d drawing_management
   ```

   在 psql 中执行（将 `<哈希值>` 替换为上一步的输出）：

   ```sql
   INSERT INTO users (id, email, username, "passwordHash", role, "createdAt", "updatedAt")
   VALUES (
     gen_random_uuid(),
     'admin@example.com',
     'admin',
     '<哈希值>',
     'ADMIN',
     NOW(),
     NOW()
   );
   ```

3. **验证管理员账户**

   ```sql
   SELECT id, email, username, role FROM users WHERE role = 'ADMIN';
   ```

   退出 psql：

   ```sql
   \q
   ```

   现在你可以使用以下凭据登录：
   - **邮箱**: `admin@example.com`
   - **用户名**: `admin`
   - **密码**: `admin123`

   > ⚠️ 登录后请立即修改默认密码！

---

### 第六步：启动开发服务器

1. **启动后端服务**

   ```powershell
   cd server
   npm run dev
   ```

   看到以下输出说明启动成功：

   ```
   Server running on port 3000
   ```

2. **启动前端服务（新开一个终端窗口）**

   ```powershell
   cd client
   npm run dev
   ```

   看到以下输出说明启动成功：

   ```
   VITE v8.x.x  ready in xxx ms

   ➜  Local:   http://localhost:5173/
   ```

3. **访问应用**

   在浏览器中打开 [http://localhost:5173](http://localhost:5173)，使用管理员账户登录。

4. **验证后端 API**

   在浏览器中访问 [http://localhost:3000/api/health](http://localhost:3000/api/health)，应返回：

   ```json
   { "status": "ok", "timestamp": "..." }
   ```

---

### 第七步：创建初始分类

登录系统后，建议先创建一些图纸分类（如设备类型），以便上传图纸时进行归类：

1. 以管理员身份登录
2. 在侧边栏导航中找到图纸管理相关功能
3. 创建常用分类，例如：
   - 机械设备
   - 电气设备
   - 管道设备
   - 仪表设备

---

## 环境变量参考

### 后端环境变量（server/.env）

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `PORT` | 否 | `3000` | 后端服务监听端口 |
| `FRONTEND_URL` | 否 | `http://localhost:5173` | 前端地址，用于 CORS 配置 |
| `DATABASE_URL` | **是** | — | PostgreSQL 连接字符串 |
| `JWT_SECRET` | **是** | — | JWT 签名密钥，生产环境必须更换 |
| `UPLOAD_DIR` | 否 | `./uploads` | 文件上传存储目录 |
| `MAX_FILE_SIZE` | 否 | `52428800` | 最大上传文件大小（字节，默认 50MB） |

**DATABASE_URL 格式说明：**

```
postgresql://[用户名]:[密码]@[主机]:[端口]/[数据库名]?schema=public
```

常见配置示例：

| 场景 | DATABASE_URL |
|------|-------------|
| 本地默认安装 | `postgresql://postgres:postgres@localhost:5432/drawing_management?schema=public` |
| 自定义密码 | `postgresql://postgres:MyP@ssw0rd@localhost:5432/drawing_management?schema=public` |
| 非默认端口 | `postgresql://postgres:postgres@localhost:5433/drawing_management?schema=public` |
| 远程数据库 | `postgresql://dbuser:password@192.168.1.100:5432/drawing_management?schema=public` |

### 前端环境变量（client/.env）

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `VITE_API_BASE_URL` | 否 | `http://localhost:3000/api` | 后端 API 地址 |

---

## 常见问题排查

### 1. 数据库连接失败

**错误信息**: `P1001: Can't reach database server`

**排查步骤**：
```powershell
# 检查 PostgreSQL 服务是否运行
pg_isready -h localhost -p 5432

# 如果服务未运行，启动它
# 方式一：使用服务管理器
net start postgresql-x64-16

# 方式二：使用 pg_ctl
pg_ctl -D "C:\Program Files\PostgreSQL\16\data" start
```

**检查 .env 中的 DATABASE_URL**：
- 确认用户名和密码正确
- 确认端口号正确（默认 5432）
- 确认数据库名 `drawing_management` 已创建

### 2. 端口被占用

**错误信息**: `EADDRINUSE: address already in use :::3000`

```powershell
# 查找占用端口的进程
netstat -ano | findstr :3000

# 终止占用进程（将 <PID> 替换为实际进程 ID）
taskkill /PID <PID> /F

# 或者修改 .env 中的 PORT 为其他端口
```

### 3. Prisma 客户端未生成

**错误信息**: `Cannot find module '@prisma/client'`

```powershell
cd server
npx prisma generate
```

### 4. 前端无法连接后端

- 确认后端服务已启动（访问 `http://localhost:3000/api/health`）
- 检查 `client/.env` 中的 `VITE_API_BASE_URL` 是否正确
- 修改 `.env` 后需要重启 Vite 开发服务器

### 5. 文件上传失败

- 确认 `server/uploads` 目录存在且有写入权限
- 检查文件大小是否超过 `MAX_FILE_SIZE` 限制
- 检查文件格式是否在允许列表中（DWG、DXF、PDF、JPG、PNG、TIFF）

### 6. 登录后页面空白

- 清除浏览器 localStorage：打开开发者工具 → Application → Local Storage → 清除
- 检查浏览器控制台是否有错误信息

---

## API 文档

### 认证接口

| 方法 | 端点 | 说明 | 认证要求 |
|------|------|------|---------|
| POST | `/api/auth/register` | 注册新用户（仅管理员） | 管理员 |
| POST | `/api/auth/login` | 用户登录 | 无 |
| GET | `/api/auth/me` | 获取当前用户信息 | 已认证 |

### 图纸接口

| 方法 | 端点 | 说明 | 认证要求 |
|------|------|------|---------|
| GET | `/api/drawings` | 图纸列表（分页、过滤） | 已认证 |
| POST | `/api/drawings` | 上传新图纸 | 工程师/管理员 |
| GET | `/api/drawings/:id` | 获取图纸详情 | 已认证 |
| PUT | `/api/drawings/:id` | 更新图纸元数据 | 工程师/管理员 |
| DELETE | `/api/drawings/:id` | 删除图纸 | 工程师/管理员 |

### 版本接口

| 方法 | 端点 | 说明 | 认证要求 |
|------|------|------|---------|
| POST | `/api/drawings/:drawingId/versions` | 上传新版本 | 工程师/管理员 |
| GET | `/api/drawings/:drawingId/versions` | 获取版本列表 | 已认证 |
| GET | `/api/drawings/:drawingId/versions/:versionId` | 获取版本详情 | 已认证 |
| GET | `/api/drawings/:drawingId/versions/:versionId/download` | 下载版本文件 | 已认证 |
| DELETE | `/api/drawings/:drawingId/versions/:versionId` | 删除版本 | 工程师/管理员 |

### 分类接口

| 方法 | 端点 | 说明 | 认证要求 |
|------|------|------|---------|
| GET | `/api/categories` | 获取分类列表 | 已认证 |
| GET | `/api/categories/:id` | 获取分类详情 | 已认证 |
| POST | `/api/categories` | 创建分类 | 管理员 |
| PUT | `/api/categories/:id` | 更新分类 | 管理员 |
| DELETE | `/api/categories/:id` | 删除分类 | 管理员 |

### 用户接口

| 方法 | 端点 | 说明 | 认证要求 |
|------|------|------|---------|
| GET | `/api/users` | 获取用户列表（分页） | 管理员 |
| GET | `/api/users/:id` | 获取用户详情 | 管理员 |
| POST | `/api/users` | 创建用户 | 管理员 |
| PUT | `/api/users/:id` | 更新用户信息 | 管理员 |
| PUT | `/api/users/:id/role` | 修改用户角色 | 管理员 |
| DELETE | `/api/users/:id` | 删除用户 | 管理员 |

### 预览接口

| 方法 | 端点 | 说明 | 认证要求 |
|------|------|------|---------|
| GET | `/api/preview/:drawingId` | 获取图纸预览信息 | 已认证 |
| GET | `/api/preview/files/:versionId` | 获取预览文件流 | 已认证 |

### 健康检查

| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/api/health` | 服务健康状态 |

---

## 运行测试

### 后端测试

```powershell
cd server
npm test
npm run test:watch
```

### 前端测试

```powershell
cd client
npm test
npm run test:watch
```

---

## 安全特性

- **Helmet**: HTTP 安全头（CSP、X-Frame-Options 等）
- **Rate Limiting**: API 100次/15分钟，认证接口 20次/15分钟
- **JWT 认证**: 基于令牌的认证与角色验证
- **密码加密**: bcrypt 哈希
- **输入验证**: 服务端全量输入校验
- **SQL 注入防护**: Prisma ORM 参数化查询
- **XSS 防护**: React 自动转义输出
- **CORS**: 限定前端源地址
- **文件类型验证**: 仅允许指定扩展名
- **文件大小限制**: 可配置最大上传大小

## 性能特性

- **响应压缩**: gzip/brotli 压缩
- **数据库索引**: 高频查询字段均已索引
- **分页查询**: 所有列表接口支持分页
- **静态文件缓存**: 上传文件缓存 1 天
- **查询优化**: Prisma select/include 精简数据获取
