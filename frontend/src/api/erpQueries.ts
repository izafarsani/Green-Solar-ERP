import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "./client";

export interface ApiProduct {
  id: string;
  sku: string;
  name: string;
  subtitle: string | null;
  category: string;
  brand: string;
  unit: string;
  conversionNote: string | null;
  stock: number;
  minStock: number;
  purchasePrice: number;
  salePrice: number;
}

export interface ApiLedgerEntry {
  id: string;
  date: string;
  document: string;
  debit: number;
  credit: number;
  runningBal: number;
  notes: string | null;
}

export interface ApiCustomer {
  id: string;
  name: string;
  phone: string;
  category: string;
  city: string;
  balance: number;
  creditLimit: number;
  terms: string;
  ledgerEntries: ApiLedgerEntry[];
}

export interface ApiSupplier {
  id: string;
  name: string;
  phone: string;
  city: string;
  payable: number;
  ledgerEntries: ApiLedgerEntry[];
}

export interface ApiInvoice {
  id: string;
  invoiceNo: string;
  customerId: string | null;
  customerName: string;
  itemsSummary: string;
  subtotal: number;
  invoiceDiscount: number;
  tax: number;
  total: number;
  paid: number;
  balance: number;
  profit: number;
  method: "CASH" | "BANK_RAAST" | "PARTIAL" | "CREDIT";
  status: "PAID" | "PARTIAL" | "CREDIT";
  postedAt: string;
}

export interface ApiExpense {
  id: string;
  date: string;
  category: string;
  description: string;
  method: "CASH" | "BANK_TRANSFER" | "RAAST";
  amount: number;
}

export interface ApiDashboardSummary {
  todaySales: number;
  todayInvoiceCount: number;
  mtdSales: number;
  mtdInvoiceCount: number;
  mtdCollected: number;
  collectionRate: number;
  stockValue: number;
  totalSkus: number;
  receivables: number;
  openAccountsCount: number;
  payables: number;
  supplierWithPayableCount: number;
  grossProfit: number;
  grossMargin: number;
  mtdExpenses: number;
  netProfit: number;
  lowStockItems: ApiProduct[];
  recentInvoices: ApiInvoice[];
}

export interface ApiReportSummary {
  netSales: number;
  cogs: number;
  grossProfit: number;
  grossMargin: number;
  operatingExpenses: number;
  netProfit: number;
  collectionsByMethod: { method: string; amount: number }[];
}

export interface ApiStaffMember {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "CASHIER" | "INVENTORY";
  status: "ACTIVE" | "INVITED";
}

export interface ApiShopSetting {
  id: string;
  shopName: string;
  branch: string;
  phone: string;
  invoicePrefix: string;
  currency: string;
  timezone: string;
  taxEnabled: boolean;
  taxRate: number;
  receiptFooter: string;
}

export function useDashboard() {
  return useQuery({
    queryKey: ["erp", "dashboard"],
    queryFn: () => apiRequest<{ data: ApiDashboardSummary; cached: boolean }>("/api/dashboard"),
  });
}

export function useProducts(filters?: { category?: string; brand?: string; search?: string }) {
  const params = new URLSearchParams();
  if (filters?.category && filters.category !== "All") params.set("category", filters.category);
  if (filters?.brand && filters.brand !== "All") params.set("brand", filters.brand);
  if (filters?.search) params.set("search", filters.search);
  const qs = params.toString();

  return useQuery({
    queryKey: ["erp", "products", filters],
    queryFn: async () => {
      const res = await apiRequest<{ data: ApiProduct[] }>(`/api/products${qs ? `?${qs}` : ""}`);
      return res.data;
    },
  });
}

export function useInvoices(filters?: { status?: string; search?: string }) {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== "All") params.set("status", filters.status.toUpperCase());
  if (filters?.search) params.set("search", filters.search);
  const qs = params.toString();

  return useQuery({
    queryKey: ["erp", "invoices", filters],
    queryFn: async () => {
      const res = await apiRequest<{ data: ApiInvoice[] }>(`/api/invoices${qs ? `?${qs}` : ""}`);
      return res.data;
    },
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      customerId?: string | null;
      customerName?: string;
      invoiceDiscount?: number;
      amountReceived?: number;
      method: "CASH" | "BANK_RAAST" | "PARTIAL" | "CREDIT";
      items: { productId: string; qty: number; lineDiscount: number }[];
    }) =>
      apiRequest<{ data: ApiInvoice }>("/api/invoices", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["erp"] });
    },
  });
}

export function useCustomers() {
  return useQuery({
    queryKey: ["erp", "customers"],
    queryFn: async () => {
      const res = await apiRequest<{ data: ApiCustomer[] }>("/api/customers");
      return res.data;
    },
  });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      phone: string;
      category: string;
      city: string;
      openingBalance: number;
      creditLimit: number;
      terms: string;
    }) =>
      apiRequest<{ data: ApiCustomer }>("/api/customers", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["erp", "customers"] });
      qc.invalidateQueries({ queryKey: ["erp", "dashboard"] });
    },
  });
}

export function useSuppliers() {
  return useQuery({
    queryKey: ["erp", "suppliers"],
    queryFn: async () => {
      const res = await apiRequest<{ data: ApiSupplier[] }>("/api/suppliers");
      return res.data;
    },
  });
}

export function usePurchases() {
  return useQuery({
    queryKey: ["erp", "purchases"],
    queryFn: async () => {
      const res = await apiRequest<{
        data: {
          id: string;
          poNo: string;
          total: number;
          payable: number;
          receivedAt: string;
          supplier: { name: string };
        }[];
      }>("/api/purchases");
      return res.data;
    },
  });
}

export function useCreatePurchase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      supplierId: string;
      supplierInvoiceNo?: string;
      tradeDiscount: number;
      paid: number;
      items: { productId: string; qty: number; unitCost?: number }[];
    }) =>
      apiRequest("/api/purchases", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["erp"] });
    },
  });
}

export function useExpenses() {
  return useQuery({
    queryKey: ["erp", "expenses"],
    queryFn: async () => {
      const res = await apiRequest<{ data: ApiExpense[] }>("/api/expenses");
      return res.data;
    },
  });
}

export function useReportSummary() {
  return useQuery({
    queryKey: ["erp", "report-summary"],
    queryFn: async () => {
      const res = await apiRequest<{ data: ApiReportSummary }>("/api/expenses/report");
      return res.data;
    },
  });
}

export function useSettings() {
  return useQuery({
    queryKey: ["erp", "settings"],
    queryFn: async () => {
      const res = await apiRequest<{ data: ApiShopSetting }>("/api/settings");
      return res.data;
    },
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<ApiShopSetting>) =>
      apiRequest("/api/settings", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["erp", "settings"] });
    },
  });
}

export function useStaff() {
  return useQuery({
    queryKey: ["erp", "staff"],
    queryFn: async () => {
      const res = await apiRequest<{ data: ApiStaffMember[] }>("/api/settings/staff");
      return res.data;
    },
  });
}

export function useLogin() {
  return useMutation({
    mutationFn: (payload: { email: string; password: string }) =>
      apiRequest<{
        token: string;
        user: { id: string; name: string; email: string; role: string };
      }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}
