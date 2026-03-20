"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getDashboardStats } from "@/services/dashboardService";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { AdminUser } from "@/types";
import {
  MdStore, MdInventory2, MdShoppingCart, MdAttachMoney,
  MdPeople, MdLocalOffer, MdBarChart, MdCategory,
  MdStar, MdNotifications, MdChat, MdArrowForward, MdRefresh,
} from "react-icons/md";

const statusColors: Record<string, string> = {
  pending: "status-pending", confirmed: "status-confirmed", processing: "status-processing",
  shipped: "status-shipped", delivered: "status-delivered", cancelled: "status-cancelled",
};

const STAT_COLORS = [
  { bg: "linear-gradient(135deg, #6366F1, #8B5CF6)", shadow: "rgba(99,102,241,0.25)" },
  { bg: "linear-gradient(135deg, #8B5CF6, #A78BFA)", shadow: "rgba(139,92,246,0.25)" },
  { bg: "linear-gradient(135deg, #3B82F6, #60A5FA)", shadow: "rgba(59,130,246,0.25)" },
  { bg: "linear-gradient(135deg, #10B981, #34D399)", shadow: "rgba(16,185,129,0.25)" },
  { bg: "linear-gradient(135deg, #F59E0B, #FBBF24)", shadow: "rgba(245,158,11,0.25)" },
];

function LoadingSkeleton() {
  return (
    <div className="animate-in">
      <div className="skeleton" style={{ height: 28, width: 160, marginBottom: 6, borderRadius: 8 }} />
      <div className="skeleton" style={{ height: 16, width: 240, marginBottom: 28, borderRadius: 6 }} />
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: 88, borderRadius: 14 }} />)}
      </div>
      <div className="skeleton" style={{ height: 160, marginBottom: 24, borderRadius: 14 }} />
      <div className="skeleton" style={{ height: 300, borderRadius: 14 }} />
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const initUser = useCallback(() => {
    let parsedUser: AdminUser | null = null;
    try {
      const d = localStorage.getItem("admin_user");
      parsedUser = d ? JSON.parse(d) : null;
    } catch { /* ignore */ }

    if (!parsedUser || !parsedUser.role) {
      try {
        const token = localStorage.getItem("admin_token");
        if (token) {
          const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
          parsedUser = {
            id: Number(payload.sub),
            email: payload.email || "",
            name: payload.name || payload.email?.split("@")[0] || "Admin",
            role: (payload.app_role || payload.role) === "super_admin" ? "super_admin" : "merchant",
            merchant_id: payload.merchant_id || null,
          };
          localStorage.setItem("admin_user", JSON.stringify(parsedUser));
        }
      } catch { /* ignore */ }
    }
    return parsedUser;
  }, []);

  const fetchData = useCallback(async () => {
    const parsedUser = initUser();
    if (parsedUser) setUser(parsedUser);
    const data = await getDashboardStats(parsedUser);
    setStats(data);
  }, [initUser]);

  useEffect(() => {
    fetchData().catch(console.error).finally(() => setLoading(false));
  }, [fetchData]);

  const { refresh, refreshing } = useAutoRefresh(fetchData, { interval: 30000 });

  const isSuper = user?.role === "super_admin";

  if (loading) return <LoadingSkeleton />;

  const cards = isSuper ? [
    { label: "Merchants", value: stats?.total_merchants ?? 0, sub: stats?.pending_merchants ? `${stats.pending_merchants} pending` : null, icon: MdStore },
    { label: "Products",  value: stats?.total_products  ?? 0, icon: MdInventory2 },
    { label: "Orders",    value: stats?.total_orders    ?? 0, icon: MdShoppingCart },
    { label: "Revenue",   value: `$${(stats?.total_revenue ?? 0).toLocaleString()}`, icon: MdAttachMoney },
    { label: "Customers", value: stats?.total_customers ?? 0, icon: MdPeople },
  ] : [
    { label: "Products", value: stats?.total_products ?? 0, icon: MdInventory2 },
    { label: "Orders",   value: stats?.total_orders   ?? 0, icon: MdShoppingCart },
    { label: "Revenue",  value: `$${(stats?.total_revenue ?? 0).toLocaleString()}`, icon: MdAttachMoney },
  ];

  const actions = [
    { label: "Orders",        icon: MdShoppingCart,   color: "#3B82F6", path: "/dashboard/orders" },
    { label: "Products",      icon: MdInventory2,     color: "#8B5CF6", path: "/dashboard/products" },
    { label: "Promotions",    icon: MdLocalOffer,     color: "#F59E0B", path: "/dashboard/promotions" },
    { label: "Reviews",       icon: MdStar,           color: "#EF4444", path: "/dashboard/reviews" },
    { label: "Analytics",     icon: MdBarChart,       color: "#6366F1", path: "/dashboard/analytics" },
    { label: "Support",       icon: MdChat,           color: "#14B8A6", path: "/dashboard/support" },
    { label: "Notifications", icon: MdNotifications,  color: "#EC4899", path: "/dashboard/notifications" },
    ...(isSuper ? [
      { label: "Merchants",  icon: MdStore,    color: "#10B981", path: "/dashboard/merchants" },
      { label: "Categories", icon: MdCategory, color: "#0EA5E9", path: "/dashboard/categories" },
    ] : []),
  ];

  return (
    <div className="animate-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--text)", letterSpacing: "-0.02em" }}>
            Dashboard
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Welcome back, {user?.name} · {isSuper ? "Super Admin" : "Merchant Admin"}
          </p>
        </div>
        <button onClick={refresh} disabled={refreshing} className="btn btn-outline" style={{ padding: "6px 12px", display: "flex", alignItems: "center", gap: 6 }} title="Refresh data">
          <MdRefresh size={18} className={refreshing ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-7">
        {cards.map((c: any, i) => {
          const colorSet = STAT_COLORS[i % STAT_COLORS.length];
          const Icon = c.icon;
          return (
            <div key={i} className="stat-card">
              <div className="icon-box icon-box-md" style={{ background: colorSet.bg, boxShadow: `0 4px 12px ${colorSet.shadow}` }}>
                <Icon size={20} />
              </div>
              <div style={{ minWidth: 0 }}>
                <p className="text-xl font-bold" style={{ color: "var(--text)", letterSpacing: "-0.02em" }}>{c.value}</p>
                <p className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>{c.label}</p>
                {c.sub && <p className="text-[10px] font-semibold" style={{ color: "var(--warning)" }}>{c.sub}</p>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="card mb-7">
        <p className="section-header">Quick Actions</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
          {actions.map((a) => {
            const Icon = a.icon;
            return (
              <button key={a.label} onClick={() => router.push(a.path)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-left transition-all"
                style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = a.color + "60"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "none"; }}
              >
                <div className="icon-box icon-box-sm" style={{ background: a.color + "15", color: a.color }}>
                  <Icon size={15} />
                </div>
                <span className="text-xs font-semibold" style={{ color: "var(--text)" }}>{a.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Orders */}
      {stats?.recent_orders && stats.recent_orders.length > 0 && (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="flex items-center justify-between" style={{ padding: "16px 20px 0" }}>
            <p className="section-header" style={{ marginBottom: 0 }}>Recent Orders</p>
            <button onClick={() => router.push("/dashboard/orders")}
              className="text-xs font-semibold flex items-center gap-1 transition-colors"
              style={{ color: "var(--text-muted)", background: "none", border: "none", cursor: "pointer" }}
              onMouseEnter={(e) => e.currentTarget.style.color = "var(--text)"}
              onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-muted)"}
            >
              View All <MdArrowForward size={14} />
            </button>
          </div>
          <div style={{ padding: "12px 0 0" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_orders.slice(0, 8).map((o: any) => (
                  <tr key={o.id} className="cursor-pointer" onClick={() => router.push("/dashboard/orders")}>
                    <td className="font-semibold">{o.order_code || `#${o.id}`}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{o.customer_name || "—"}</td>
                    <td className="font-bold" style={{ fontFeatureSettings: "'tnum'" }}>${o.total}</td>
                    <td>
                      <span className={`badge ${statusColors[o.status] || ""}`}>
                        {o.status}
                      </span>
                    </td>
                    <td style={{ color: "var(--text-muted)", fontSize: 12 }}>
                      {o.created_at ? new Date(o.created_at).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
