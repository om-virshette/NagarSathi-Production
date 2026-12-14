import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ImagePlus,
  MapPin,
  LogOut,
  RefreshCw,
  Search,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import api from "../api/axios";
import "../styles/worker-dashboard.css";

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/")
  .replace(/\/api\/?$/, "")
  .replace(/\/$/, "");

function imageUrl(value) {
  if (!value) return "";
  const raw = String(value).trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/")) return `${API_ORIGIN}${raw}`;
  if (raw.startsWith("media/")) return `${API_ORIGIN}/${raw}`;
  return `${API_ORIGIN}/media/${raw.replace(/^\/+/, "")}`;
}

function statusLabel(status) {
  return String(status || "PENDING").replaceAll("_", " ");
}

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function getErrorMessage(error) {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  if (data?.detail) return data.detail;
  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : typeof value === "string" ? value : JSON.stringify(value)}`)
      .join(" | ");
  }
  return error?.message || "Something went wrong. Please try again.";
}

export default function WorkerDashboard() {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState("");
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidencePreview, setEvidencePreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    navigate("/login", { replace: true });
  }

  const loadComplaints = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await api.get("complaints/");
      const rows = Array.isArray(response.data) ? response.data : response.data?.results || [];
      // The backend should already restrict WORKER accounts to assigned complaints.
      setComplaints(rows);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  useEffect(() => {
    return () => {
      if (evidencePreview) URL.revokeObjectURL(evidencePreview);
    };
  }, [evidencePreview]);

  const stats = useMemo(() => ({
    total: complaints.length,
    active: complaints.filter((c) => c.status === "IN_PROGRESS").length,
    pending: complaints.filter((c) => c.status === "PENDING").length,
    resolved: complaints.filter((c) => c.status === "RESOLVED").length,
  }), [complaints]);

  const filteredComplaints = useMemo(() => {
    const query = search.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchesFilter = filter === "ALL" || c.status === filter;
      const text = [c.title, c.description, c.category, c.area, c.id, c.department_name]
        .filter(Boolean).join(" ").toLowerCase();
      return matchesFilter && (!query || text.includes(query));
    });
  }, [complaints, filter, search]);

  function openResolution(complaint) {
    setSelected(complaint);
    setNotes("");
    setEvidenceFile(null);
    setEvidencePreview("");
    setNotice("");
    setError("");
  }

  function closeResolution() {
    if (submitting) return;
    if (evidencePreview) URL.revokeObjectURL(evidencePreview);
    setSelected(null);
    setNotes("");
    setEvidenceFile(null);
    setEvidencePreview("");
  }

  function handleEvidenceChange(event) {
    const file = event.target.files?.[0] || null;
    if (evidencePreview) URL.revokeObjectURL(evidencePreview);
    setEvidenceFile(file);
    setEvidencePreview(file ? URL.createObjectURL(file) : "");
  }

  async function submitResolution(event) {
    event.preventDefault();
    if (!selected) return;
    if (!notes.trim()) {
      setError("Please describe the work completed before submitting.");
      return;
    }
    if (!evidenceFile) {
      setError("Please upload a photo showing the completed solution.");
      return;
    }

    const formData = new FormData();
    formData.append("notes", notes.trim());
    // Must match the file field declared by ResolutionRecordSerializer.
    formData.append("evidence_image", evidenceFile);

    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await api.post(`complaints/${selected.id}/resolve/`, formData);
      closeResolution();
      setNotice(`Complaint #${selected.id} was submitted as resolved with your solution photo.`);
      await loadComplaints(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="wd-page">
      <div className="wd-container">
        <header className="wd-header">
          <div className="wd-heading">
            <div className="wd-eyebrow"><span className="wd-eyebrow-dot" /> NAGARSATHI • WORKER PORTAL</div>
            <h1>Worker Dashboard</h1>
            <p>View the civic problems assigned to you, complete the work, and upload a photo as proof of resolution.</p>
          </div>
          <div className="wd-header-actions">
            <button className="wd-refresh" type="button" onClick={() => loadComplaints(true)} disabled={refreshing || loading}>
              <RefreshCw size={17} className={refreshing ? "wd-spin" : ""} />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
            <button className="wd-logout-btn" type="button" onClick={handleLogout}>
              <LogOut size={17} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {error && !selected && (
          <div className="wd-alert wd-alert-error"><AlertCircle size={18} /><span>{error}</span></div>
        )}
        {notice && <div className="wd-alert wd-alert-success"><CheckCircle2 size={18} /><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss message"><X size={16} /></button></div>}

        <section className="wd-stats" aria-label="Complaint summary">
          <StatCard label="Assigned to me" value={stats.total} icon={<ClipboardList />} tone="blue" />
          <StatCard label="In progress" value={stats.active} icon={<Clock3 />} tone="amber" />
          <StatCard label="Pending" value={stats.pending} icon={<AlertCircle />} tone="violet" />
          <StatCard label="Resolved" value={stats.resolved} icon={<CheckCircle2 />} tone="green" />
        </section>

        <section className="wd-panel">
          <div className="wd-panel-head">
            <div>
              <h2>My assigned complaints</h2>
              <p>Open a complaint to review the issue and submit completion evidence.</p>
            </div>
            <span className="wd-count">{filteredComplaints.length} complaints</span>
          </div>

          <div className="wd-toolbar">
            <label className="wd-search">
              <Search size={18} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, area, category..." />
            </label>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter complaints">
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {loading ? (
            <div className="wd-state"><span className="wd-loader" /><p>Loading your assigned complaints...</p></div>
          ) : filteredComplaints.length === 0 ? (
            <div className="wd-empty">
              <div className="wd-empty-icon"><ClipboardList size={28} /></div>
              <h3>No complaints found</h3>
              <p>{search || filter !== "ALL" ? "Try changing your search or status filter." : "When staff assigns a complaint to your account, it will appear here."}</p>
            </div>
          ) : (
            <div className="wd-complaint-list">
              {filteredComplaints.map((complaint) => (
                <article className="wd-complaint" key={complaint.id}>
                  <div className="wd-complaint-photo">
                    {complaint.image ? (
                      <img src={imageUrl(complaint.image)} alt={`Reported issue for complaint ${complaint.id}`} />
                    ) : (
                      <div className="wd-photo-placeholder"><ImagePlus size={24} /><span>No issue photo</span></div>
                    )}
                  </div>
                  <div className="wd-complaint-main">
                    <div className="wd-complaint-title-row">
                      <span className="wd-complaint-id">COMPLAINT #{complaint.id}</span>
                      <StatusBadge status={complaint.status} />
                    </div>
                    <h3>{complaint.title || "Untitled complaint"}</h3>
                    <p className="wd-description">{complaint.description || "No description provided."}</p>
                    <div className="wd-meta">
                      <span><MapPin size={15} /> {complaint.area || "Location not specified"}</span>
                      <span><ClipboardList size={15} /> {complaint.category || "Other"}</span>
                      <span><Clock3 size={15} /> {formatDate(complaint.created_at)}</span>
                    </div>
                    {complaint.status === "RESOLVED" && <div className="wd-resolved-note"><CheckCircle2 size={15} /> Resolution submitted</div>}
                  </div>
                  <div className="wd-complaint-actions">
                    <button className="wd-button wd-button-secondary" type="button" onClick={() => setSelected(complaint)}>
                      View details <ArrowUpRight size={16} />
                    </button>
                    {complaint.status !== "RESOLVED" && complaint.status !== "REJECTED" && (
                      <button className="wd-button wd-button-primary" type="button" onClick={() => openResolution(complaint)}>
                        <Upload size={16} /> Submit solution
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="wd-footer"><UserRound size={15} /> Only complaints assigned to your worker account should be shown. Assignment and access permissions must be enforced by Django as well as the frontend.</footer>
      </div>

      {selected && (
        <div className="wd-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) closeResolution(); }}>
          <section className="wd-modal" role="dialog" aria-modal="true" aria-labelledby="wd-modal-title">
            <header className="wd-modal-header">
              <div><span className="wd-complaint-id">COMPLAINT #{selected.id}</span><h2 id="wd-modal-title">{selected.title || "Complaint details"}</h2></div>
              <button className="wd-icon-button" type="button" onClick={closeResolution} aria-label="Close" disabled={submitting}><X size={20} /></button>
            </header>

            {error && <div className="wd-alert wd-alert-error"><AlertCircle size={18} /><span>{error}</span></div>}

            <div className="wd-modal-body">
              <div className="wd-modal-photo">
                {selected.image ? <img src={imageUrl(selected.image)} alt={`Reported issue for complaint ${selected.id}`} /> : <div className="wd-photo-placeholder"><ImagePlus size={26} /><span>No complaint image was saved</span></div>}
              </div>
              <div className="wd-detail-grid">
                <Detail label="Status"><StatusBadge status={selected.status} /></Detail>
                <Detail label="Category">{selected.category || "Other"}</Detail>
                <Detail label="Department">{selected.department_name || "Not assigned"}</Detail>
                <Detail label="Area">{selected.area || "Not specified"}</Detail>
                <Detail label="Reported by">{selected.citizen_username || "Citizen"}</Detail>
                <Detail label="Reported on">{formatDate(selected.created_at)}</Detail>
              </div>
              <div className="wd-detail-description"><span>Description</span><p>{selected.description || "No description provided."}</p></div>

              {selected.status !== "RESOLVED" && selected.status !== "REJECTED" && (
                <form className="wd-resolution-form" onSubmit={submitResolution}>
                  <div className="wd-form-heading"><h3>Submit completed work</h3><p>Add a short report and upload a clear photo showing the problem has been fixed.</p></div>
                  <label className="wd-field"><span>Work completed / resolution notes <b>*</b></span><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="Explain what you repaired, cleaned, replaced, or completed..." required /></label>
                  <label className="wd-field"><span>Solution photo <b>*</b></span>
                    <input className="wd-file-input" type="file" accept="image/*" capture="environment" onChange={handleEvidenceChange} required />
                    <span className="wd-file-help">Upload a photo taken after the work is completed. JPG, PNG or another browser-supported image format.</span>
                  </label>
                  {evidencePreview && <div className="wd-evidence-preview"><img src={evidencePreview} alt="Preview of solution evidence" /><button type="button" onClick={() => { URL.revokeObjectURL(evidencePreview); setEvidencePreview(""); setEvidenceFile(null); }}><X size={15} /> Remove photo</button></div>}
                  <div className="wd-resolution-warning">Submitting the report marks this complaint as <strong>Resolved</strong>. Check your notes and photo before submitting.</div>
                  <div className="wd-modal-actions">
                    <button className="wd-button wd-button-secondary" type="button" onClick={closeResolution} disabled={submitting}>Cancel</button>
                    <button className="wd-button wd-button-primary" type="submit" disabled={submitting}>{submitting ? "Submitting..." : <><CheckCircle2 size={17} /> Submit resolution</>}</button>
                  </div>
                </form>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function StatCard({ label, value, icon, tone }) {
  return <div className={`wd-stat wd-stat-${tone}`}><div className="wd-stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>;
}

function StatusBadge({ status }) {
  const normalized = String(status || "PENDING").toLowerCase();
  return <span className={`wd-status wd-status-${normalized}`}>{statusLabel(status)}</span>;
}

function Detail({ label, children }) {
  return <div className="wd-detail"><span>{label}</span><div>{children}</div></div>;
}
