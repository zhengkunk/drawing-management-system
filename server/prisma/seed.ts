import 'dotenv/config'
import { PrismaClient, Role } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcrypt'

const connectionString = (process.env.DATABASE_URL || '').replace(/^"|"$/g, '')
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter, log: ['error'] })

const SALT_ROUNDS = 10

const DEFAULT_ADMIN = {
  email: process.env.ADMIN_EMAIL || 'admin@example.com',
  username: process.env.ADMIN_USERNAME || 'admin',
  password: process.env.ADMIN_PASSWORD || 'admin123',
  role: Role.ADMIN,
}

const DEFAULT_CATEGORIES = [
  { name: '机械设备', description: '机械设备相关图纸' },
  { name: '电气设备', description: '电气设备相关图纸' },
  { name: '管道设备', description: '管道设备相关图纸' },
  { name: '仪表设备', description: '仪表设备相关图纸' },
]

async function main() {
  console.log('🌱 开始种子数据初始化...\n')

  const existingAdmin = await prisma.user.findFirst({
    where: { role: Role.ADMIN },
  })

  if (existingAdmin) {
    console.log('⏭️  管理员账户已存在，跳过创建')
    console.log(`   现有管理员: ${existingAdmin.username} (${existingAdmin.email})\n`)
  } else {
    const passwordHash = await bcrypt.hash(DEFAULT_ADMIN.password, SALT_ROUNDS)

    const admin = await prisma.user.create({
      data: {
        email: DEFAULT_ADMIN.email,
        username: DEFAULT_ADMIN.username,
        passwordHash,
        role: DEFAULT_ADMIN.role,
      },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
      },
    })

    console.log('✅ 管理员账户创建成功')
    console.log(`   邮箱:   ${admin.email}`)
    console.log(`   用户名: ${admin.username}`)
    console.log(`   角色:   ${admin.role}`)
    console.log(`   密码:   ${DEFAULT_ADMIN.password}`)
    console.log('   ⚠️  请登录后立即修改默认密码！\n')
  }

  console.log('📁 初始化默认分类...')
  for (const cat of DEFAULT_CATEGORIES) {
    const existing = await prisma.category.findUnique({
      where: { name: cat.name },
    })
    if (existing) {
      console.log(`   ⏭️  分类 "${cat.name}" 已存在，跳过`)
    } else {
      await prisma.category.create({ data: cat })
      console.log(`   ✅ 分类 "${cat.name}" 创建成功`)
    }
  }

  console.log('\n🎉 种子数据初始化完成！')
}

main()
  .catch((e) => {
    console.error('❌ 种子数据初始化失败:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
