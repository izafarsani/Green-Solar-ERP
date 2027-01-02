import {
  ExpenseMethod,
  InvoiceStatus,
  PaymentMethod,
  PrismaClient,
  QuotationStatus,
  UserRole,
  UserStatus,
} from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function hashPwd(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  // 1. Shop Settings
  await prisma.shopSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      shopName: "Green Solar Mall — Lahore",
      branch: "Main Branch",
      phone: "+92 300 0000000",
      invoicePrefix: "INV-2026-",
      currency: "PKR",
      timezone: "Asia/Karachi",
      taxEnabled: false,
      taxRate: 0,
      receiptFooter: "Thank you for choosing clean solar energy!",
    },
  });

  // 2. Staff Users (default password for dev preview: demo12345)
  const usersCount = await prisma.user.count();
  if (usersCount === 0) {
    await prisma.user.createMany({
      data: [
        {
          name: "Tariq Mahmood",
          email: "tariq@greensolar.pk",
          passwordHash: hashPwd("demo12345"),
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
        },
        {
          name: "Salman Qureshi",
          email: "salman@greensolar.pk",
          passwordHash: hashPwd("demo12345"),
          role: UserRole.MANAGER,
          status: UserStatus.ACTIVE,
        },
        {
          name: "Usman Ali",
          email: "usman@greensolar.pk",
          passwordHash: hashPwd("demo12345"),
          role: UserRole.CASHIER,
          status: UserStatus.ACTIVE,
        },
        {
          name: "Kamran Bhatti",
          email: "kamran@greensolar.pk",
          passwordHash: hashPwd("demo12345"),
          role: UserRole.INVENTORY,
          status: UserStatus.ACTIVE,
        },
      ],
    });
  }

  // 3. Products
  const productsCount = await prisma.product.count();
  if (productsCount > 0) {
    console.log(`Products already seeded (${productsCount}). Skipping ERP seed.`);
    return;
  }

  const productData = [
    {
      sku: "SP-CAN-620",
      name: "Canadian Solar 620W N-Type",
      subtitle: "TOPCon Bifacial · Tier-1",
      category: "Solar Panels",
      brand: "Canadian Solar",
      unit: "pcs",
      stock: 64,
      minStock: 20,
      purchasePrice: 20500,
      salePrice: 23500,
    },
    {
      sku: "SP-LON-645",
      name: "Longi Extent BF 645W",
      subtitle: "Hi-MO X6 Bifacial Module",
      category: "Solar Panels",
      brand: "Longi",
      unit: "pcs",
      stock: 42,
      minStock: 16,
      purchasePrice: 21800,
      salePrice: 24900,
    },
    {
      sku: "INV-ITL-6K",
      name: "Itel Energy 6 kW Pro",
      subtitle: "Hybrid IP65 Dual MPPT",
      category: "Inverters",
      brand: "Itel Energy",
      unit: "pcs",
      stock: 11,
      minStock: 5,
      purchasePrice: 178000,
      salePrice: 205000,
    },
    {
      sku: "INV-ONE-6.2K",
      name: "One On 6.2 kW Hybrid",
      subtitle: "WiFi Dongle · 2-Yr Warranty",
      category: "Inverters",
      brand: "One On",
      unit: "pcs",
      stock: 3,
      minStock: 5,
      purchasePrice: 132000,
      salePrice: 154000,
    },
    {
      sku: "BAT-APX-100",
      name: "Apex 48V 100Ah LiFePO4",
      subtitle: "5.12 kWh Lithium Rack Battery",
      category: "Batteries",
      brand: "Apex",
      unit: "pcs",
      stock: 2,
      minStock: 4,
      purchasePrice: 265000,
      salePrice: 305000,
    },
    {
      sku: "BAT-DY-5K",
      name: "Dyness 5.12 kWh Powerbox",
      subtitle: "Wall-mount LiFePO4 · CAN/RS485",
      category: "Batteries",
      brand: "Dyness",
      unit: "pcs",
      stock: 8,
      minStock: 4,
      purchasePrice: 272000,
      salePrice: 312000,
    },
    {
      sku: "CAB-DC-6MM",
      name: "DC Solar Cable 6mm² Tinned",
      subtitle: "1500V UV-Resistant Copper",
      category: "Mounting & Cables",
      brand: "Fast Cables",
      unit: "roll",
      conversionNote: "1 Roll = 100 m",
      stock: 14,
      minStock: 6,
      purchasePrice: 28500,
      salePrice: 34000,
    },
    {
      sku: "PRO-SPD-1000",
      name: "DC SPD & Combiner Box 2-in-1",
      subtitle: "1000V Surge Arrestor + Fuse",
      category: "Protection & SPD",
      brand: "Chint",
      unit: "pcs",
      stock: 4,
      minStock: 8,
      purchasePrice: 12500,
      salePrice: 16200,
    },
  ];

  const products = await Promise.all(
    productData.map((p) => prisma.product.create({ data: p })),
  );
  const bySku = new Map(products.map((p) => [p.sku, p]));

  // 4. Customers & Ledger Entries
  const bilal = await prisma.customer.create({
    data: {
      name: "Bilal Traders Multan",
      phone: "+92 300 8842109",
      category: "Solar Installer",
      city: "Multan",
      openingBalance: 180000,
      balance: 485000,
      creditLimit: 750000,
      terms: "15 Days Credit",
      ledgerEntries: {
        create: [
          {
            date: new Date("2026-12-05T10:00:00Z"),
            document: "Opening Balance",
            debit: 180000,
            credit: 0,
            runningBal: 180000,
          },
          {
            date: new Date("2026-12-25T11:15:00Z"),
            document: "INV-2026-0142",
            debit: 487000,
            credit: 0,
            runningBal: 667000,
          },
          {
            date: new Date("2026-12-25T11:16:00Z"),
            document: "RCPT-2026-0114 (Raast)",
            debit: 0,
            credit: 182000,
            runningBal: 485000,
          },
        ],
      },
    },
  });

  const brightVolt = await prisma.customer.create({
    data: {
      name: "BrightVolt EPC Lahore",
      phone: "+92 321 4450912",
      category: "EPC Contractor",
      city: "Lahore",
      openingBalance: 400000,
      balance: 540000,
      creditLimit: 1200000,
      terms: "30 Days Credit",
    },
  });

  const rehan = await prisma.customer.create({
    data: {
      name: "Rehan Solar Solutions",
      phone: "+92 333 7719204",
      category: "Solar Installer",
      city: "Faisalabad",
      openingBalance: 180000,
      balance: 180000,
      creditLimit: 500000,
      terms: "7 Days Credit",
    },
  });

  await prisma.customer.create({
    data: {
      name: "Indus Cold Storage",
      phone: "+92 301 6602841",
      category: "Commercial / Industrial",
      city: "Gujranwala",
      openingBalance: 125000,
      balance: 125000,
      creditLimit: 1000000,
      terms: "30 Days Credit",
    },
  });

  // 5. Suppliers
  const sunpower = await prisma.supplier.create({
    data: {
      name: "SunPower Distributors Karachi",
      phone: "+92 300 2291044",
      city: "Karachi",
      payable: 490000,
      ledgerEntries: {
        create: [
          {
            date: new Date("2026-12-08T10:00:00Z"),
            document: "PO-2026-0041",
            debit: 0,
            credit: 990000,
            runningBal: 990000,
          },
          {
            date: new Date("2026-12-18T14:00:00Z"),
            document: "PAY-2026-0054 (Bank)",
            debit: 500000,
            credit: 0,
            runningBal: 490000,
          },
        ],
      },
    },
  });

  await prisma.supplier.create({
    data: {
      name: "Apex Energy Imports",
      phone: "+92 322 8814002",
      city: "Lahore",
      payable: 265000,
    },
  });

  const fastCables = await prisma.supplier.create({
    data: {
      name: "Fast Cables Wholesale",
      phone: "+92 331 5509182",
      city: "Lahore",
      payable: 135000,
    },
  });

  // 6. Sample Invoices
  const pCan = bySku.get("SP-CAN-620")!;
  const pItel = bySku.get("INV-ITL-6K")!;
  const pApex = bySku.get("BAT-APX-100")!;
  const pSpd = bySku.get("PRO-SPD-1000")!;
  const pLon = bySku.get("SP-LON-645")!;

  await prisma.invoice.create({
    data: {
      invoiceNo: "INV-2026-0142",
      customerId: bilal.id,
      customerName: bilal.name,
      itemsSummary: "12× Canadian 620W, 1× Itel 6 kW",
      subtotal: 487000,
      invoiceDiscount: 0,
      tax: 0,
      total: 487000,
      paid: 387000,
      balance: 100000,
      profit: 63000,
      method: PaymentMethod.PARTIAL,
      status: InvoiceStatus.PARTIAL,
      postedAt: new Date("2026-12-25T11:15:00Z"),
      items: {
        create: [
          {
            productId: pCan.id,
            productName: pCan.name,
            sku: pCan.sku,
            qty: 12,
            unitPrice: pCan.salePrice,
            unitCost: pCan.purchasePrice,
            lineTotal: 12 * pCan.salePrice,
            lineProfit: 12 * (pCan.salePrice - pCan.purchasePrice),
          },
          {
            productId: pItel.id,
            productName: pItel.name,
            sku: pItel.sku,
            qty: 1,
            unitPrice: pItel.salePrice,
            unitCost: pItel.purchasePrice,
            lineTotal: pItel.salePrice,
            lineProfit: pItel.salePrice - pItel.purchasePrice,
          },
        ],
      },
    },
  });

  await prisma.invoice.create({
    data: {
      invoiceNo: "INV-2026-0141",
      customerId: rehan.id,
      customerName: rehan.name,
      itemsSummary: "1× Apex 48V 100Ah, 2× SPD Box",
      subtotal: 337400,
      invoiceDiscount: 0,
      tax: 0,
      total: 337400,
      paid: 337400,
      balance: 0,
      profit: 47400,
      method: PaymentMethod.BANK_RAAST,
      status: InvoiceStatus.PAID,
      postedAt: new Date("2026-12-25T09:40:00Z"),
      items: {
        create: [
          {
            productId: pApex.id,
            productName: pApex.name,
            sku: pApex.sku,
            qty: 1,
            unitPrice: pApex.salePrice,
            unitCost: pApex.purchasePrice,
            lineTotal: pApex.salePrice,
            lineProfit: pApex.salePrice - pApex.purchasePrice,
          },
          {
            productId: pSpd.id,
            productName: pSpd.name,
            sku: pSpd.sku,
            qty: 2,
            unitPrice: pSpd.salePrice,
            unitCost: pSpd.purchasePrice,
            lineTotal: 2 * pSpd.salePrice,
            lineProfit: 2 * (pSpd.salePrice - pSpd.purchasePrice),
          },
        ],
      },
    },
  });

  // 7. Sample Quotation
  await prisma.quotation.create({
    data: {
      quoteNo: "QT-2026-0089",
      customerId: brightVolt.id,
      customerName: brightVolt.name,
      status: QuotationStatus.ACCEPTED,
      issuedAt: new Date("2026-12-25T09:00:00Z"),
      validUntil: new Date("2027-01-08T23:59:59Z"),
      subtotal: 16 * pLon.salePrice + pItel.salePrice,
      discount: 0,
      total: 16 * pLon.salePrice + pItel.salePrice,
      notes: "Prices valid for 14 days subject to USD/PKR stability.",
      items: {
        create: [
          {
            productId: pLon.id,
            productName: pLon.name,
            qty: 16,
            unitPrice: pLon.salePrice,
            lineTotal: 16 * pLon.salePrice,
          },
          {
            productId: pItel.id,
            productName: pItel.name,
            qty: 1,
            unitPrice: pItel.salePrice,
            lineTotal: pItel.salePrice,
          },
        ],
      },
    },
  });

  // 8. Sample Purchase Receipt
  await prisma.purchase.create({
    data: {
      poNo: "PO-2026-0047",
      supplierId: fastCables.id,
      supplierInvoiceNo: "FC-LHR-4410",
      subtotal: 285000,
      tradeDiscount: 0,
      total: 285000,
      paid: 150000,
      payable: 135000,
      receivedAt: new Date("2026-12-22T12:00:00Z"),
      items: {
        create: [
          {
            productId: bySku.get("CAB-DC-6MM")!.id,
            productName: bySku.get("CAB-DC-6MM")!.name,
            qty: 10,
            unitCost: 28500,
            lineTotal: 285000,
          },
        ],
      },
    },
  });

  // 9. Operating Expenses
  await prisma.expense.createMany({
    data: [
      {
        date: new Date("2026-12-24T10:00:00Z"),
        category: "Shop Rent",
        description: "Main Branch Showroom — Dec 2026",
        method: ExpenseMethod.BANK_TRANSFER,
        amount: 185000,
      },
      {
        date: new Date("2026-12-21T10:00:00Z"),
        category: "Salaries",
        description: "Counter & Warehouse Staff Advance",
        method: ExpenseMethod.BANK_TRANSFER,
        amount: 95000,
      },
      {
        date: new Date("2026-12-18T10:00:00Z"),
        category: "Transport / Bilty",
        description: "Panels unloading & crane freight",
        method: ExpenseMethod.CASH,
        amount: 42500,
      },
      {
        date: new Date("2026-12-12T10:00:00Z"),
        category: "Utilities",
        description: "LESCO Electricity & Fiber Internet",
        method: ExpenseMethod.RAAST,
        amount: 31000,
      },
      {
        date: new Date("2026-12-08T10:00:00Z"),
        category: "Hospitality",
        description: "Installer tea, stationery & thermal rolls",
        method: ExpenseMethod.CASH,
        amount: 19000,
      },
    ],
  });

  console.log(
    `Seeded Green Solar Mall ERP: 4 staff, ${products.length} products, 4 customers, 3 suppliers (${sunpower.name}), 2 invoices, 1 quotation, 1 PO, 5 expenses.`,
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
