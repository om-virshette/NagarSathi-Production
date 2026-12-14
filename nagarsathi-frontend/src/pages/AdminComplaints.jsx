
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, RefreshCw, Search, Eye, MapPin,
  UserRound, HardHat, ClipboardCheck, MessageSquare,
  AlertCircle, CalendarDays
} from "lucide-react";
import api from "../api/axios";
import "../styles/admin-complaints.css";

const STATUS_OPTIONS = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "REJECTED", label: "Rejected" }
];

function asList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.complaints)) return data.complaints;
  return [];
}

function formatDate(value) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not recorded" : date.toLocaleString();
}

function getStatusClass(status) {
  return String(status || "unknown").toLowerCase();
}

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("complaints/");
      setComplaints(asList(response.data));
    } catch (err) {
      const code = err.response?.status;

      if (code === 401) {
        setError("Your login session is invalid or expired. Sign in again.");
      } else if (code === 403) {
        setError("Your account does not have permission to view complaints.");
      } else {
        setError(
          err.response?.data?.detail ||
          "Could not load complaints. Check the Django API."
        );
      }

      setComplaints([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const categories = [...new Set(
    complaints.map((item) => item.category).filter(Boolean)
  )];

  const query = search.trim().toLowerCase();

  const filtered = complaints.filter((item) => {
    const matchesSearch = [
      item.id,
      item.title,
      item.description,
      item.area,
      item.category,
      item.citizen_username,
      item.department_name,
      item.assigned_worker_name,
      item.reviewed_by_name,
      item.reviewed_by_username
    ].some((value) => String(value ?? "").toLowerCase().includes(query));

    return (
      matchesSearch &&
      (statusFilter === "ALL" || item.status === statusFilter) &&
      (categoryFilter === "ALL" || item.category === categoryFilter)
    );
  });

  const countStatus = (status) =>
    complaints.filter((item) => item.status === status).length;

  return (
    <div className="ac-page">
      <header className="ac-header">
        <div>
          <Link to="/admin/dashboard" className="ac-back-link">
            <ArrowLeft size={17} /> Admin Dashboard
          </Link>
          <p className="ac-eyebrow">ADMINISTRATION / COMPLAINTS</p>
          <h1>Complaint Management</h1>
          <p className="ac-subtitle">
            Review complaints, monitor staff decisions and track assigned workers.
          </p>
        </div>

        <button
          className="ac-refresh-button"
          onClick={loadComplaints}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="ac-error" role="alert">
          <AlertCircle size={20} />
          <div>
            <strong>Unable to load complaints</strong>
            <p>{error}</p>
            {error.includes("session") && (
              <Link to="/admin">Go to Admin Login</Link>
            )}
          </div>
        </div>
      )}

      <section className="ac-stats">
        <article className="ac-stat">
          <span>Total Complaints</span>
          <strong>{loading ? "—" : complaints.length}</strong>
        </article>
        <article className="ac-stat ac-stat-pending">
          <span>Pending</span>
          <strong>{loading ? "—" : countStatus("PENDING")}</strong>
        </article>
        <article className="ac-stat ac-stat-progress">
          <span>In Progress</span>
          <strong>{loading ? "—" : countStatus("IN_PROGRESS")}</strong>
        </article>
        <article className="ac-stat ac-stat-resolved">
          <span>Resolved</span>
          <strong>{loading ? "—" : countStatus("RESOLVED")}</strong>
        </article>
      </section>

      <section className="ac-card">
        <div className="ac-card-heading">
          <div>
            <h2>All Citizen Complaints</h2>
            <p>
              {loading ? "Loading data..." : `${filtered.length} complaints shown`}
            </p>
          </div>
        </div>

        <div className="ac-filters">
          <div className="ac-search">
            <Search size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search complaint, citizen, staff or worker..."
              aria-label="Search complaints"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter status"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter category"
          >
            <option value="ALL">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="ac-empty">
            <RefreshCw size={25} className="ac-spin" />
            <p>Loading complaints...</p>
          </div>
        ) : error ? (
          <div className="ac-empty">
            <AlertCircle size={28} />
            <p>Check the error above, then retry.</p>
            <button className="ac-action-button" onClick={loadComplaints}>
              Try Again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="ac-empty">
            <ClipboardCheck size={30} />
            <h3>No complaints found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          <div className="ac-table-wrap">
            <table className="ac-table">
              <thead>
                <tr>
                  <th>Complaint</th>
                  <th>Citizen</th>
                  <th>Department</th>
                  <th>Reviewed By</th>
                  <th>Assigned Worker</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="ac-complaint">
                      <strong>#{item.id} · {item.title || "Untitled"}</strong>
                      <small>{formatDate(item.created_at)}</small>
                    </td>
                    <td>{item.citizen_username || "Unknown"}</td>
                    <td>{item.department_name || "Not assigned"}</td>
                    <td>
                      <div className="ac-person">
                        <UserRound size={16} />
                        <div>
                          <strong>
                            {item.reviewed_by_name ||
                              item.reviewed_by_username ||
                              "Not reviewed"}
                          </strong>
                          <small>{formatDate(item.reviewed_at)}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="ac-person">
                        <HardHat size={16} />
                        <span>{item.assigned_worker_name || "Not assigned"}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`ac-status ac-status-${getStatusClass(item.status)}`}>
                        {String(item.status || "UNKNOWN").replaceAll("_", " ")}
                      </span>
                    </td>
                    <td>
                      <button
                        className="ac-view-button"
                        onClick={() => setExpandedId(
                          expandedId === item.id ? null : item.id
                        )}
                      >
                        <Eye size={15} />
                        {expandedId === item.id ? "Hide" : "View"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filtered.map((item) => expandedId === item.id && (
              <section className="ac-details" key={`details-${item.id}`}>
                <div className="ac-details-header">
                  <div>
                    <span>COMPLAINT #{item.id}</span>
                    <h3>{item.title || "Untitled complaint"}</h3>
                  </div>
                  <span className={`ac-status ac-status-${getStatusClass(item.status)}`}>
                    {String(item.status || "UNKNOWN").replaceAll("_", " ")}
                  </span>
                </div>

                <div className="ac-detail-grid">
                  <div><span>Citizen</span><strong>{item.citizen_username || "Unknown"}</strong></div>
                  <div><span>Category</span><strong>{item.category || "Other"}</strong></div>
                  <div><span>Department</span><strong>{item.department_name || "Not assigned"}</strong></div>
                  <div><span>Assigned worker</span><strong>{item.assigned_worker_name || "Not assigned"}</strong></div>
                  <div><span>Reviewed by</span><strong>{item.reviewed_by_name || item.reviewed_by_username || "Not reviewed"}</strong></div>
                  <div><span>Review date</span><strong>{formatDate(item.reviewed_at)}</strong></div>
                  <div><span>Reported on</span><strong>{formatDate(item.created_at)}</strong></div>
                  <div><span>Resolved on</span><strong>{formatDate(item.resolved_at)}</strong></div>
                </div>

                <div className="ac-detail-section">
                  <h4><MessageSquare size={16} /> Description</h4>
                  <p>{item.description || "No description provided."}</p>
                </div>

                <div className="ac-detail-section">
                  <h4><ClipboardCheck size={16} /> Staff Review Remarks</h4>
                  <p>{item.review_remarks || "No review remarks recorded."}</p>
                </div>

                <div className="ac-detail-section">
                  <h4><MapPin size={16} /> Location</h4>
                  <p>
                    {item.area || "Area not specified"}
                    {item.latitude != null && item.longitude != null
                      ? ` · ${item.latitude}, ${item.longitude}`
                      : ""}
                  </p>
                </div>

                {item.image && (
                  <div className="ac-detail-section">
                    <h4>Complaint Image</h4>
                    <a
                      href={String(item.image).startsWith("http")
                        ? item.image
                        : `http://127.0.0.1:8000${item.image}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View submitted image
                    </a>
                  </div>
                )}

                <div className="ac-detail-footer">
                  <CalendarDays size={16} />
                  <span>Last updated: {formatDate(item.updated_at)}</span>
                </div>
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
