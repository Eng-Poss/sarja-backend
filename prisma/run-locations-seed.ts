import { PrismaClient } from '@prisma/client';
import { seedLocations } from './seed/locations.seed';

// Prisma سيتولى تحميل الإعدادات تلقائياً عند التشغيل عبر الأمر الرسمي
const prisma = new PrismaClient();

async function main() {
  console.log('🚀 جاري تشغيل Seed المواقع...');
  await seedLocations(prisma);
  console.log('🎉 تم الانتهاء بنجاح!');
}

main()
  .catch((e) => {
    console.error('❌ فشل تشغيل Seed المواقع:', e);
    process.exit(1);
  }
).finally(async () => {
    await prisma.$disconnect();
  });