import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction([
    prisma.invoiceItem.deleteMany(),
    prisma.invoice.deleteMany(),
    prisma.quotationItem.deleteMany(),
    prisma.quotation.deleteMany(),
    prisma.purchaseItem.deleteMany(),
    prisma.purchase.deleteMany(),
    prisma.ledgerEntry.deleteMany(),
    prisma.expense.deleteMany(),
    prisma.fundTransaction.deleteMany(),
    prisma.siteSurvey.deleteMany(),
    prisma.lead.deleteMany(),
    prisma.product.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.supplier.deleteMany(),
  ]);

  const users = await prisma.user.count();
  console.log(`Cleared all transactional/catalog data. Preserved ${users} staff accounts and ShopSetting.`);
}

main()
  .catch((err) => {
    console.error("Clear error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
