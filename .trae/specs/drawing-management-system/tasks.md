# Tasks

- [x] Task 1: 初始化项目架构和技术栈配置
  - [x] SubTask 1.1: 初始化前端 React 项目（Vite + TypeScript + TailwindCSS）
  - [x] SubTask 1.2: 配置后端 Node.js 项目（Express + TypeScript + Prisma）
  - [x] SubTask 1.3: 配置 PostgreSQL 数据库连接和 Prisma Schema
  - [x] SubTask 1.4: 配置开发环境和环境变量管理

- [x] Task 2: 设计并实现数据库模型
  - [x] SubTask 2.1: 创建 User 模型（用户信息、角色、密码哈希）
  - [x] SubTask 2.2: 创建 Drawing 模型（图纸元数据、设备类型、图纸编号）
  - [x] SubTask 2.3: 创建 DrawingVersion 模型（版本历史、文件路径、版本信息）
  - [x] SubTask 2.4: 创建 Category 模型（设备类型、项目分类）
  - [x] SubTask 2.5: 生成数据库迁移文件并执行

- [x] Task 3: 实现用户认证和授权系统
  - [x] SubTask 3.1: 实现用户注册和登录接口（JWT 认证）
  - [x] SubTask 3.2: 实现密码加密和验证（bcrypt）
  - [x] SubTask 3.3: 实现基于角色的权限中间件
  - [x] SubTask 3.4: 实现前端登录页面和认证状态管理

- [x] Task 4: 实现图纸上传和存储功能
  - [x] SubTask 4.1: 实现文件上传接口（支持多格式验证）
  - [x] SubTask 4.2: 实现文件存储管理（本地存储，按日期/类型分类）
  - [x] SubTask 4.3: 实现图纸元数据创建和数据库记录
  - [x] SubTask 4.4: 实现前端上传组件和表单验证

- [x] Task 5: 实现图纸检索和分类功能
  - [x] SubTask 5.1: 实现图纸列表查询接口（分页、排序）
  - [x] SubTask 5.2: 实现精确检索接口（图纸编号、设备类型）
  - [x] SubTask 5.3: 实现模糊查询接口（关键词搜索）
  - [x] SubTask 5.4: 实现前端搜索和过滤组件

- [x] Task 6: 实现图纸版本控制功能
  - [x] SubTask 6.1: 实现版本创建接口（自动版本号递增）
  - [x] SubTask 6.2: 实现版本历史查询接口
  - [x] SubTask 6.3: 实现版本回溯接口（获取历史版本文件）
  - [x] SubTask 6.4: 实现前端版本历史展示组件

- [x] Task 7: 实现图纸预览功能
  - [x] SubTask 7.1: 实现图片格式预览接口（JPG、PNG、TIFF）
  - [x] SubTask 7.2: 实现 PDF 预览接口
  - [x] SubTask 7.3: 实现前端预览组件（支持多种格式）

- [x] Task 8: 实现权限管理界面
  - [x] SubTask 8.1: 实现用户管理接口（CRUD）
  - [x] SubTask 8.2: 实现角色分配接口
  - [x] SubTask 8.3: 实现前端用户管理和角色分配界面

- [x] Task 9: 实现主界面和导航
  - [x] SubTask 9.1: 实现主布局组件（侧边栏、顶部导航）
  - [x] SubTask 9.2: 实现仪表盘页面
  - [x] SubTask 9.3: 实现路由配置和权限路由保护

- [x] Task 10: 系统集成和测试
  - [x] SubTask 10.1: 编写 API 集成测试
  - [x] SubTask 10.2: 编写前端组件单元测试
  - [x] SubTask 10.3: 端到端测试（上传、检索、权限验证流程）
  - [x] SubTask 10.4: 性能优化和安全加固

# Task Dependencies

- [Task 2] depends on [Task 1]
- [Task 3] depends on [Task 2]
- [Task 4] depends on [Task 2], [Task 3]
- [Task 5] depends on [Task 2], [Task 4]
- [Task 6] depends on [Task 2], [Task 4]
- [Task 7] depends on [Task 4]
- [Task 8] depends on [Task 3]
- [Task 9] depends on [Task 3], [Task 4], [Task 5]
- [Task 10] depends on [Task 3], [Task 4], [Task 5], [Task 6], [Task 7], [Task 8], [Task 9]
