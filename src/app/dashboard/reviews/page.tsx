"use client";
import { useState, useEffect, useCallback } from "react";
import * as reviewService from "@/services/reviewService";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { Review } from "@/types";
import { MdRefresh } from "react-icons/md";

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "visible" | "hidden">("all");
  const [toast, setToast] = useState<{ show: boolean; message: string; type: "success" | "error" }>({ show: false, message: "", type: "success" });

  const load = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (filter === "visible") params.is_visible = true;
      if (filter === "hidden") params.is_visible = false;
      const data = await reviewService.listReviews(params);
      setReviews(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const { refresh, refreshing } = useAutoRefresh(load, { interval: 30000 });

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3000);
  };

  const toggleVisibility = async (review: Review) => {
    try {
      await reviewService.toggleVisibility(review.id, !review.is_visible);
      showToast(`Review ${!review.is_visible ? "shown" : "hidden"}`);
      load();
    } catch (e) {
      showToast("Failed to update review", "error");
    }
  };

  const deleteReview = async (review: Review) => {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      await reviewService.deleteReview(review.id);
      showToast("Review deleted");
      load();
    } catch (e) {
      showToast("Failed to delete review", "error");
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <span key={i} style={{ color: i < rating ? "#f59e0b" : "#d1d5db", fontSize: 14 }}>&#9733;</span>
    ));
  };

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : "0.0";

  return (
    <div className="animate-in">
      {toast.show && (
        <div style={{ position: "fixed", top: 20, right: 20, zIndex: 100, padding: "12px 20px", borderRadius: 8, background: toast.type === "success" ? "#10b981" : "#ef4444", color: "white", fontWeight: 500, fontSize: 14, boxShadow: "0 4px 12px rgba(0,0,0,0.15)" }}>
          {toast.message}
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>Reviews</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            {reviews.length} reviews | Avg rating: {avgRating}
          </p>
        </div>
        <button onClick={refresh} disabled={refreshing} className="btn btn-outline" style={{ padding: "6px 12px", display: "flex", alignItems: "center", gap: 6 }} title="Refresh data">
          <MdRefresh size={18} className={refreshing ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="card">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Total Reviews</p>
          <p className="text-2xl font-bold" style={{ color: "var(--text)" }}>{reviews.length}</p>
        </div>
        <div className="card">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Average Rating</p>
          <p className="text-2xl font-bold" style={{ color: "#f59e0b" }}>{avgRating}</p>
        </div>
        <div className="card">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Visible</p>
          <p className="text-2xl font-bold" style={{ color: "#10b981" }}>{reviews.filter(r => r.is_visible).length}</p>
        </div>
        <div className="card">
          <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>Hidden</p>
          <p className="text-2xl font-bold" style={{ color: "#ef4444" }}>{reviews.filter(r => !r.is_visible).length}</p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-4">
        {(["all", "visible", "hidden"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium capitalize"
            style={{ background: filter === f ? "var(--accent)" : "var(--bg-secondary)", color: filter === f ? "var(--bg)" : "var(--text-secondary)", border: `1px solid ${filter === f ? "var(--accent)" : "var(--border)"}` }}>
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div className="text-center py-12" style={{ color: "var(--text-muted)" }}>Loading...</div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-12" style={{ color: "var(--text-muted)" }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>&#9733;</div>
            <p>No reviews found</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Customer</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Visible</th>
                <th>Date</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map(r => (
                <tr key={r.id}>
                  <td className="font-medium" style={{ maxWidth: 200 }}>{r.product_name || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{r.customer_name || "—"}</td>
                  <td>{renderStars(r.rating)}</td>
                  <td style={{ maxWidth: 300, color: "var(--text-secondary)", fontSize: 13 }}>
                    {r.comment ? (r.comment.length > 80 ? r.comment.slice(0, 80) + "..." : r.comment) : <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No comment</span>}
                  </td>
                  <td>
                    <button onClick={() => toggleVisibility(r)} style={{ width: 44, height: 24, position: "relative", cursor: "pointer", background: "none", border: "none" }}>
                      <div style={{ width: "100%", height: "100%", borderRadius: 12, background: r.is_visible ? "#10b981" : "#d1d5db", transition: "background 0.3s" }} />
                      <div style={{ position: "absolute", width: 18, height: 18, borderRadius: "50%", background: "white", top: 3, transition: "transform 0.3s", transform: r.is_visible ? "translateX(23px)" : "translateX(3px)" }} />
                    </button>
                  </td>
                  <td style={{ color: "var(--text-muted)", fontSize: 12 }}>{r.created_at ? new Date(r.created_at).toLocaleDateString() : "—"}</td>
                  <td style={{ textAlign: "right" }}>
                    <button onClick={() => deleteReview(r)} className="text-xs font-medium" style={{ color: "var(--danger, #ef4444)" }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
