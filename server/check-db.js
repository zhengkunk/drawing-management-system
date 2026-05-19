const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')
require('dotenv').config()

async function main() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
  const prisma = new PrismaClient({ adapter })
  
  const users = await prisma.user.findMany({
    select: { id: true, username: true, role: true, email: true }
  })
  
  console.log('\n数据库用户角色状态:')
  console.log('─'.repeat(60))
  users.forEach(u => {
    console.log(`${u.role.padEnd(10)} | ${u.username.padEnd(12)} | ${u.email}`)
  })
  console.log('─'.repeat(60))
  
  await prisma.$disconnect()
}

main().catch(console.error)
