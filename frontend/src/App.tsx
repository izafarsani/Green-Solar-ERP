import { useState } from "react";
import Layout from "./components/Layout";
import { INITIAL_CUSTOMERS, PRODUCTS } from "./data/mockData";
import AddCustomerPage from "./pages/AddCustomerPage";
import DailySalesPage from "./pages/DailySalesPage";
import DashboardPage from "./pages/DashboardPage";
import InventoryPage from "./pages/InventoryPage";
import LedgersPage from "./pages/LedgersPage";
import LoginPage from "./pages/LoginPage";
import PosInvoicePage from "./pages/PosInvoicePage";
import PurchasesPage from "./pages/PurchasesPage";
import QuotationPage from "./pages/QuotationPage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";
import type { CustomerAccount, RouteId } from "./types/erp";

const BREADCRUMBS: Record<Exclude<RouteId, "login">, [string, string]> = {
  dashboard: ["Main", "Dashboard"],
  inventory: ["Inventory", "All Products"],
  "daily-sales": ["Sales", "Daily Sales"],
  pos: ["Sales", "Create Invoice"],
  quotations: ["Sales", "Quotations"],
  purchases: ["Purchases", "Stock Receiving"],
  ledgers: ["Accounts", "Ledgers"],
  reports: ["Accounts", "Reports & Expenses"],
  settings: ["Administration", "Settings & Backup"],
  "add-customer": ["Accounts", "Add New Customer"],
};

export default function App() {
  const [route, setRoute] = useState<RouteId>("dashboard");
  const [customers, setCustomers] = useState<CustomerAccount[]>(INITIAL_CUSTOMERS);

  const lowStockCount = PRODUCTS.filter((p) => p.stock <= p.minStock).length;

  const handleAddCustomer = (customer: CustomerAccount) => {
    setCustomers((prev) => [customer, ...prev]);
  };

  if (route === "login") {
    return <LoginPage onLogin={() => setRoute("dashboard")} />;
  }

  return (
    <Layout
      activeRoute={route}
      onNavigate={setRoute}
      breadcrumb={BREADCRUMBS[route]}
      lowStockCount={lowStockCount}
    >
      {route === "dashboard" && <DashboardPage onNavigate={setRoute} />}
      {route === "inventory" && <InventoryPage />}
      {route === "daily-sales" && <DailySalesPage onNavigate={setRoute} />}
      {route === "pos" && <PosInvoicePage onNavigate={setRoute} />}
      {route === "quotations" && <QuotationPage onNavigate={setRoute} />}
      {route === "purchases" && <PurchasesPage onNavigate={setRoute} />}
      {route === "ledgers" && <LedgersPage customers={customers} onNavigate={setRoute} />}
      {route === "reports" && <ReportsPage />}
      {route === "settings" && <SettingsPage />}
      {route === "add-customer" && (
        <AddCustomerPage
          customers={customers}
          onAddCustomer={handleAddCustomer}
          onNavigate={setRoute}
        />
      )}
    </Layout>
  );
}
