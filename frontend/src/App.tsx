import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sun } from "lucide-react";
import { apiRequest, getAuthToken, setAuthToken } from "./api/client";
import Layout from "./components/Layout";
import { INITIAL_CUSTOMERS, PRODUCTS } from "./data/mockData";
import AddCustomerPage from "./pages/AddCustomerPage";
import DailySalesPage from "./pages/DailySalesPage";
import DashboardPage from "./pages/DashboardPage";
import InventoryPage from "./pages/InventoryPage";
import LedgersPage from "./pages/LedgersPage";
import LoginPage, { type AuthUser } from "./pages/LoginPage";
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
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [route, setRoute] = useState<RouteId>("dashboard");
  const [customers, setCustomers] = useState<CustomerAccount[]>(INITIAL_CUSTOMERS);

  const handleSignOut = () => {
    setAuthToken(null);
    setUser(null);
    setRoute("dashboard");
    queryClient.clear();
  };

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    apiRequest<{ user: AuthUser }>("/api/auth/me")
      .then((res) => setUser(res.user))
      .catch(() => {
        setAuthToken(null);
        setUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    const onUnauthorized = () => handleSignOut();
    window.addEventListener("auth:unauthorized", onUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", onUnauthorized);
  }, []);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#14243A] text-white">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#16A36A] shadow-lg">
          <Sun className="h-6 w-6 animate-spin" />
        </div>
        <p className="mt-4 text-sm font-medium text-[#B7C7E4]">Verifying session...</p>
      </div>
    );
  }

  if (!user || route === "login") {
    return (
      <LoginPage
        onLogin={(authenticatedUser) => {
          setUser(authenticatedUser);
          setRoute("dashboard");
          queryClient.invalidateQueries();
        }}
      />
    );
  }

  const lowStockCount = PRODUCTS.filter((p) => p.stock <= p.minStock).length;

  const handleAddCustomer = (customer: CustomerAccount) => {
    setCustomers((prev) => [customer, ...prev]);
  };

  return (
    <Layout
      user={user}
      activeRoute={route}
      onNavigate={setRoute}
      onSignOut={handleSignOut}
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
