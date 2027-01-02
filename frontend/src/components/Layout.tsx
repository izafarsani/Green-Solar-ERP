import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  ChevronRight,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Search,
  Settings,
  Sun,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { AuthUser } from "../pages/LoginPage";
import type { RouteId } from "../types/erp";

interface LayoutProps {
  user: AuthUser;
  activeRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  onSignOut: () => void;
  breadcrumb: [string, string];
  lowStockCount: number;
  children: ReactNode;
}

interface NavGroup {
  label: string;
  items: { id: RouteId; label: string; icon: typeof LayoutDashboard; badge?: string }[];
}

export default function Layout({
  user,
  activeRoute,
  onNavigate,
  onSignOut,
  breadcrumb,
  lowStockCount,
  children,
}: LayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const safeBreadcrumb: [string, string] = breadcrumb ?? ["Main", "Dashboard"];
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const roleLabel =
    user.role === "ADMIN"
      ? "Admin · Full Access"
      : user.role === "MANAGER"
        ? "Manager"
        : user.role === "INVENTORY"
          ? "Inventory Manager"
          : "Cashier";

  const navGroups: NavGroup[] = [
    {
      label: "MAIN",
      items: [{ id: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      label: "INVENTORY",
      items: [
        { id: "inventory", label: "All Products", icon: Package },
        {
          id: "inventory",
          label: "Low Stock Alerts",
          icon: AlertTriangle,
          badge: lowStockCount > 0 ? String(lowStockCount) : undefined,
        },
      ],
    },
    {
      label: "SALES",
      items: [
        { id: "daily-sales", label: "Daily Sales", icon: ReceiptText },
        { id: "pos", label: "Create Invoice", icon: FilePlus2 },
        { id: "quotations", label: "Quotations", icon: FileText },
      ],
    },
    {
      label: "PURCHASES & ACCOUNTS",
      items: [
        { id: "purchases", label: "Purchases", icon: Truck },
        { id: "contacts", label: "Customers & Suppliers", icon: Users },
        { id: "ledgers", label: "Ledgers & Vouchers", icon: BookOpen },
        { id: "expenses", label: "Expenses", icon: Wallet },
        { id: "reports", label: "Reports", icon: BarChart3 },
      ],
    },
    {
      label: "ADMINISTRATION",
      items: [{ id: "settings", label: "Settings & Backup", icon: Settings }],
    },
  ];

  const handleNav = (route: RouteId) => {
    onNavigate(route);
    setDrawerOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#14243A] text-white">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <button
          onClick={() => handleNav("dashboard")}
          className="flex items-center gap-3 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#16A36A] text-white shadow-sm">
            <Sun className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">Green Solar Mall</p>
            <p className="truncate text-[11px] text-[#B7C7E4]">PKR · Main Branch</p>
          </div>
        </button>
        <button
          onClick={() => setDrawerOpen(false)}
          className="rounded-md p-1 text-[#B7C7E4] hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold tracking-wider text-[#8291AC]">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.id === activeRoute && item.label !== "Low Stock Alerts";
                return (
                  <button
                    key={item.label}
                    onClick={() => handleNav(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium transition duration-100 ${
                      isActive
                        ? "bg-[#16A36A] text-white shadow-sm"
                        : "text-[#D4E3FF]/85 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#182230]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sign out footer */}
      <div className="border-t border-white/10 p-3">
        <button
          onClick={() => {
            setDrawerOpen(false);
            onSignOut();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[#B7C7E4] transition hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-[#182230]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#0B1C32]/60" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E4E7EC] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              className="shrink-0 rounded-lg border border-[#E4E7EC] p-2 text-[#5F687C] hover:bg-[#EFF1F4] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden min-w-0 items-center gap-1.5 whitespace-nowrap text-xs text-[#5F687C] sm:flex">
              <span className="shrink-0 font-medium text-[#182230]">Green Solar Mall</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8E9194]" />
              <span className="shrink-0">{safeBreadcrumb[0]}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8E9194]" />
              <span className="truncate font-semibold text-[#14243A]">{safeBreadcrumb[1]}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8E9194]" />
              <input
                id="global-search"
                name="global-search"
                type="text"
                placeholder="Search SKU, invoice, customer..."
                className="w-48 rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] py-1.5 pl-8 pr-3 text-xs text-[#182230] outline-none transition focus:border-[#16A36A] focus:bg-white lg:w-64"
              />
            </div>

            <span className="hidden whitespace-nowrap rounded-full bg-[#14243A]/10 px-2.5 py-1 text-[11px] font-semibold text-[#14243A] xl:inline-flex">
              {roleLabel}
            </span>

            <button
              onClick={() => handleNav("inventory")}
              title="Low stock alerts"
              className="relative shrink-0 rounded-lg border border-[#E4E7EC] p-2 text-[#5F687C] hover:bg-[#EFF1F4]"
            >
              <Bell className="h-4 w-4" />
              {lowStockCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#DC3545] text-[9px] font-bold text-white">
                  {lowStockCount}
                </span>
              )}
            </button>

            <div className="flex shrink-0 items-center gap-2.5 border-l border-[#E4E7EC] pl-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#14243A] text-xs font-bold text-white">
                {initials}
              </div>
              <div className="hidden whitespace-nowrap text-left sm:block">
                <p className="text-xs font-semibold leading-tight text-[#182230]">{user.name}</p>
                <p className="text-[11px] leading-tight text-[#5F687C]">Asia/Karachi</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
