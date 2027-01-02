import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Sun } from "lucide-react";
import { setAuthToken } from "../api/client";
import { useLogin } from "../api/erpQueries";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function LoginPage({ onLogin }: { onLogin: (user: AuthUser) => void }) {
  const [showPwd, setShowPwd] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const loginMutation = useLogin();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await loginMutation.mutateAsync({
        email: email.trim(),
        password,
      });
      setAuthToken(res.token);
      onLogin(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password");
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Branding Panel */}
      <div className="flex flex-col justify-between bg-[#14243A] p-8 text-white sm:p-12">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A36A] text-white">
            <Sun className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold">Green Solar Mall</p>
            <p className="text-xs text-[#B7C7E4]">Solar Retail &amp; Inventory ERP</p>
          </div>
        </div>

        <div className="my-12 max-w-md space-y-5">
          <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#C0FFD7]">
            Cloud PostgreSQL · PKR · Asia/Karachi
          </span>
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Precision Counter &amp; Stock Control
          </h1>
          <p className="text-sm leading-relaxed text-[#B7C7E4]">
            Manage solar panels, hybrid inverters, lithium batteries, atomic POS invoicing,
            customer ledgers, and daily profit — all in one secure workspace.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-lg border border-white/10 bg-white/5 p-3.5">
              <p className="font-mono text-lg font-bold text-[#C0FFD7]">30 SKUs</p>
              <p className="text-xs text-[#B7C7E4]">Preloaded Solar Catalogue</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 p-3.5">
              <p className="font-mono text-lg font-bold text-[#C0FFD7]">A4 &amp; 80mm</p>
              <p className="text-xs text-[#B7C7E4]">Invoice &amp; Thermal Print</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#8291AC]">
          Role-Based Access: Admin · Manager · Cashier · Inventory
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center bg-[#F5F7FA] p-6 sm:p-12">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md space-y-5 rounded-[14px] border border-[#E4E7EC] bg-white p-8 shadow-sm"
        >
          <div>
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#14243A]/10 text-[#14243A]">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="text-2xl font-bold text-[#14243A]">Sign In</h2>
            <p className="mt-1 text-sm text-[#5F687C]">
              Authentication required to access Green Solar Mall ERP
            </p>
          </div>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-[#5F687C]">Email Address</span>
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@greensolar.pk"
              className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2.5 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
            />
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-[#5F687C]">Password</span>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2.5 pr-10 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
              />
              <button
                type="button"
                aria-label={showPwd ? "Hide password" : "Show password"}
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-3 top-2.5 text-[#8E9194] hover:text-[#14243A]"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {error && (
            <p className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-xs font-medium text-[#93000A]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16A36A] py-2.5 text-sm font-semibold text-white transition hover:bg-[#128A59] disabled:opacity-60"
          >
            {loginMutation.isPending ? "Signing In..." : "Sign In to Workspace"}{" "}
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="text-center text-[11px] text-[#8E9194]">
            Contact your administrator if you need an account or password reset.
          </p>
        </form>
      </div>
    </div>
  );
}
