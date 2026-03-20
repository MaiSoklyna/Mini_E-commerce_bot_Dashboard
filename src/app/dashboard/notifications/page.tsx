"use client";
import { useState, useEffect, useCallback } from "react";
import * as notificationService from "@/services/notificationService";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { supabase } from "@/lib/supabase";
import { MdRefresh } from "react-icons/md";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [sending, setSending] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [form, setForm] = useState({
    type: "promo" as "order_update" | "promo" | "system",
    title: "",
    body: "",
    target: "all" as "all" | "single",
    user_id: 0,
  });
  const [toast, setToast] = useState<{ show: boolean; message: string; type: "success" | "error" }>({ show: false, message: "", type: "success" });
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const params: any = {};
      if (typeFilter !== "all") params.type = typeFilter;
      const data = await notificationService.listNotifications(params);
      setNotifications(data);
    } catch (e: any) {
      console.error(e);
      if (e?.message?.includes("401") || e?.code === "PGRST301") {
        setError("Authentication error. Please log out and log in again.");
      } else {
        setError(e?.message || "Failed to load notifications");
      }
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [typeFilter]);

  const { refresh, refreshing } = useAutoRefresh(load, { interval: 30000 });

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3000);
  };

  const openCreate = async () => {
    setForm({ type: "promo", title: "", body: "", target: "all", user_id: 0 });
    // Load users for single target
    try {
      const { data } = await supabase.from("users").select("id, first_name, last_name, username").eq("is_active", true).limit(200);
      setUsers(data || []);
    } catch { }
    setModal(true);
  };

  const send = async () => {
    if (!form.title.trim() || !form.body.trim()) {
      showToast("Title and body are required", "error");
      return;
    }
    if (form.target === "single" && !form.user_id) {
      showToast("Please select a user", "error");
      return;
    }

    setSending(true);
    try {
      if (form.target === "single") {
        await notificationService.sendNotification({
          user_id: form.user_id,
          type: form.type,
          title: form.title,
          body: form.body,
        });
        showToast("Notification sent");
      } else {
        // Send to all active users
        const { data: allUsers } = await supabase.from("users").select("id").eq("is_active", true);
        if (allUsers && allUsers.length > 0) {
          const userIds = allUsers.map(u => u.id);
          await notificationService.sendBulkNotification(userIds, {
            type: form.type,
            title: form.title,
            body: form.body,
          });
          showToast(`Notification sent to ${userIds.length} users`);
        }
      }
      setModal(false);
      load();
    } catch (e: any) {
      showToast(e.message || "Failed to send notification", "error");
    }
    setSending(false);
  };

  const deleteNotification = async (id: number) => {
    try {
      await notificationService.deleteNotification(id);
      showToast("Notification deleted");
      load();
    } catch {
      showToast("Failed to delete", "error");
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "order_update": return "status-confirmed";
      case "promo": return "status-pending";
      case "system": return "status-processing";
      default: return "";
    }
  };

  return (
    <div className="animate-in">
      {toast.show && (
        <div style={{ position: "fixed", top: 20, right: 20, zIndex: 100, padding: "12px 20px", borderRadius: 8, background: toast.type === "success" ? "#10b981" : "#ef4444", color: "white", fontWeight: 500, fontSize: 14, boxShadow: "0 4px 12px rgba(0,0,0,0.15)" }}>
          {toast.message}
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>Notifications</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>{notifications.length} notifications sent</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={refresh} disabled={refreshing} className="btn btn-outline" style={{ padding: "6px 12px", display: "flex", alignItems: "center", gap: 6 }} title="Refresh data">
            <MdRefresh size={18} className={refreshing ? "animate-spin" : ""} />
          </button>
          <button onClick={openCreate} className="btn btn-primary">+ Send Notification</button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="card mb-4" style={{ background: "var(--danger-light)", borderColor: "var(--danger)", padding: "12px 16px" }}>
          <p className="text-sm font-medium" style={{ color: "var(--danger)" }}>{error}</p>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-1 mb-4">
        {["all", "order_update", "promo", "system"].map(t => (
          <button key={t} onClick={() => setTypeFilter(t)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium capitalize"
            style={{ background: typeFilter === t ? "var(--accent)" : "var(--bg-secondary)", color: typeFilter === t ? "var(--bg)" : "var(--text-secondary)", border: `1px solid ${typeFilter === t ? "var(--accent)" : "var(--border)"}` }}>
            {t === "all" ? "All" : t.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div className="text-center py-12" style={{ color: "var(--text-muted)" }}>Loading...</div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12" style={{ color: "var(--text-muted)" }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>&#128276;</div>
            <p>No notifications sent yet</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Title</th>
                <th>Body</th>
                <th>User</th>
                <th>Read</th>
                <th>Date</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {notifications.map(n => (
                <tr key={n.id}>
                  <td><span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold capitalize ${getTypeColor(n.type)}`}>{n.type?.replace("_", " ")}</span></td>
                  <td className="font-medium" style={{ maxWidth: 200 }}>{n.title}</td>
                  <td style={{ maxWidth: 300, color: "var(--text-secondary)", fontSize: 13 }}>{n.body?.length > 60 ? n.body.slice(0, 60) + "..." : n.body}</td>
                  <td style={{ color: "var(--text-secondary)", fontSize: 13 }}>{n.user_name || `User #${n.user_id}`}</td>
                  <td>{n.is_read ? <span style={{ color: "#10b981" }}>Yes</span> : <span style={{ color: "var(--text-muted)" }}>No</span>}</td>
                  <td style={{ color: "var(--text-muted)", fontSize: 12 }}>{n.sent_at ? new Date(n.sent_at).toLocaleDateString() : "—"}</td>
                  <td style={{ textAlign: "right" }}>
                    <button onClick={() => deleteNotification(n.id)} className="text-xs font-medium" style={{ color: "var(--danger, #ef4444)" }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Send Modal */}
      {modal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.5)", padding: 16 }} onClick={() => setModal(false)}>
          <div className="card animate-in" style={{ width: "100%", maxWidth: 520, maxHeight: "90vh", overflow: "auto" }} onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-4" style={{ color: "var(--text)" }}>Send Notification</h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--text-secondary)" }}>Type</label>
                <select className="input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as any })}>
                  <option value="promo">Promo</option>
                  <option value="order_update">Order Update</option>
                  <option value="system">System</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--text-secondary)" }}>Target</label>
                <select className="input" value={form.target} onChange={e => setForm({ ...form, target: e.target.value as any })}>
                  <option value="all">All Active Users</option>
                  <option value="single">Single User</option>
                </select>
              </div>

              {form.target === "single" && (
                <div>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--text-secondary)" }}>User</label>
                  <select className="input" value={form.user_id} onChange={e => setForm({ ...form, user_id: +e.target.value })}>
                    <option value={0}>Select user</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.first_name ? `${u.first_name} ${u.last_name || ""}`.trim() : u.username || `User #${u.id}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--text-secondary)" }}>Title *</label>
                <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Notification title" />
              </div>

              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "var(--text-secondary)" }}>Body *</label>
                <textarea className="input" style={{ minHeight: 80, resize: "vertical" }} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} placeholder="Notification message..." />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setModal(false)} className="btn btn-outline">Cancel</button>
              <button onClick={send} disabled={sending} className="btn btn-primary">
                {sending ? "Sending..." : form.target === "all" ? "Send to All" : "Send"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
