import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sun } from "lucide-react";
import { apiRequest, getAuthToken, setAuthToken } from "./api/client";
import { useProducts } from "./api/erpQueries";
import Layout from "./components/Layout";
import AddCustomerPage from "./pages/AddCustomerPage";
import ContactsPage from "./pages/ContactsPage";
import DailySalesPage from "./pages/DailySalesPage";
import DashboardPage from "./pages/DashboardPage";
import ExpensesPage from "./pages/ExpensesPage";
import InventoryPage from "./pages/InventoryPage";
import LedgersPage from "./pages/LedgersPage";
import LoginPage, { type AuthUser } from "./pages/LoginPage";
import PosInvoicePage from "./pages/PosInvoicePage";
import PurchasesPage from "./pages/PurchasesPage";
import QuotationPage from "./pages/QuotationPage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";
import type { RouteId } from "./types/erp";

const BREADCRUMBS: Record<Exclude<RouteId, "login">, [string, string]> = {
  dashboard: ["Main", "Dashboard"],
  inventory: ["Inventory", "All Products"],
  "daily-sales": ["Sales", "Daily Sales"],
  pos: ["Sales", "Create Invoice"],
  quotations: ["Sales", "Quotations"],
  purchases: ["Purchases", "Stock Receiving"],
  contacts: ["Accounts", "Customers & Suppliers"],
  ledgers: ["Accounts", "Ledgers & Vouchers"],
  expenses: ["Accounts", "Expenses"],
  reports: ["Accounts", "Reports"],
  settings: ["Administration", "Settings & Backup"],
  "add-customer": ["Accounts", "Add New Customer"],
};

function AuthenticatedApp({
  user,
  onSignOut,
}: {
  user: AuthUser;
  onSignOut: () => void;
}) {
  const [route, setRoute] = useState<RouteId>("dashboard");
  const products = useProducts().data ?? [];
  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;

  return (
    <Layout
      user={user}
      activeRoute={route}
      onNavigate={setRoute}
      onSignOut={onSignOut}
      breadcrumb={
        route === "login"
          ? ["Main", "Dashboard"]
          : (BREADCRUMBS[route] ?? ["Main", "Dashboard"])
      }
      lowStockCount={lowStockCount}
    >
      {route === "dashboard" && <DashboardPage onNavigate={setRoute} />}
      {route === "inventory" && <InventoryPage />}
      {route === "daily-sales" && <DailySalesPage onNavigate={setRoute} />}
      {route === "pos" && <PosInvoicePage onNavigate={setRoute} />}
      {route === "quotations" && <QuotationPage onNavigate={setRoute} />}
      {route === "purchases" && <PurchasesPage onNavigate={setRoute} />}
      {route === "contacts" && <ContactsPage onNavigate={setRoute} />}
      {route === "ledgers" && <LedgersPage onNavigate={setRoute} />}
      {route === "expenses" && <ExpensesPage />}
      {route === "reports" && <ReportsPage onNavigate={setRoute} />}
      {route === "settings" && <SettingsPage />}
      {route === "add-customer" && <AddCustomerPage onNavigate={setRoute} />}
    </Layout>
  );
}

export default function App() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const handleSignOut = () => {
    setAuthToken(null);
    setUser(null);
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

  if (!user) {
    return (
      <LoginPage
        onLogin={(authenticatedUser) => {
          setUser(authenticatedUser);
          queryClient.invalidateQueries();
        }}
      />
    );
  }

  return <AuthenticatedApp user={user} onSignOut={handleSignOut} />;
}
