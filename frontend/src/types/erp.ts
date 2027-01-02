export type RouteId =
  | "dashboard"
  | "inventory"
  | "daily-sales"
  | "pos"
  | "quotations"
  | "purchases"
  | "contacts"
  | "ledgers"
  | "reports"
  | "expenses"
  | "settings"
  | "add-customer"
  | "login";

export interface Product {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  category:
    | "Solar Panels"
    | "Inverters"
    | "Batteries"
    | "Mounting & Cables"
    | "Protection & SPD";
  brand: string;
  unit: string;
  conversionNote?: string;
  stock: number;
  minStock: number;
  purchasePrice: number;
  salePrice: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNo: string;
  dateTime: string;
  customer: string;
  itemsSummary: string;
  total: number;
  paid: number;
  balance: number;
  profit: number;
  discount: number;
  status: "Paid" | "Partial" | "Credit";
  method: "Cash" | "Bank / Raast" | "Partial" | "Credit";
}

export interface CustomerAccount {
  id: string;
  name: string;
  phone: string;
  category: "Solar Installer" | "EPC Contractor" | "Walk-in Retail" | "Commercial / Industrial";
  city: string;
  balance: number;
  creditLimit: number;
  terms: string;
  entries: {
    date: string;
    document: string;
    debit: number;
    credit: number;
    runningBal: number;
  }[];
}

export interface SupplierAccount {
  id: string;
  name: string;
  phone: string;
  city: string;
  payable: number;
  entries: {
    date: string;
    document: string;
    debit: number;
    credit: number;
    runningBal: number;
  }[];
}

export interface ExpenseRecord {
  id: string;
  date: string;
  category: string;
  description: string;
  method: "Cash" | "Bank Transfer" | "Raast";
  amount: number;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: "Admin / Owner" | "Manager" | "Cashier" | "Inventory Manager";
  status: "Active" | "Invited";
}

export interface PurchaseReceipt {
  poNo: string;
  supplier: string;
  date: string;
  total: number;
  payable: number;
}
