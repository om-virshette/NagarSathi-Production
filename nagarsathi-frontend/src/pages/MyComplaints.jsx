
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  AlertCircle,
  MapPin,
  RefreshCw,
} from "lucide-react";

import api from "../api/axios";
import "../styles/my-complaints.css";

const STATUS_OPTIONS = [
  "ALL",
  "PENDING",
  "IN_PROGRESS",
  "RESOLVED",
  "REJECTED",
];

const STATUS_LABELS = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
};

function StatusBadge({ status }) {
  const normalized = String(status || "PENDING").toUpperCase();

  const Icon =
    normalized === "RESOLVED"
      ? CheckCircle2
      : normalized === "REJECTED"
        ? XCircle
        : normalized === "IN_PROGRESS"
          ? RefreshCw
          : Clock;

  return (
    <span className={`mc-status mc-status-${normalized.toLowerCase()}`}>
      <Icon size={15} />
      {STATUS_LABELS[normalized] || normalized.replaceAll("_", " ")}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const fetchComplaints = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("complaints/");
      const data = response.data;

      // Supports both a regular array and Django REST Framework pagination.
      const results = Array.isArray(data) ? data : data?.results;

      if (!Array.isArray(results)) {
        throw new Error(
          "Unexpected complaints API response. Expected an array or a results array."
        );
      }

      setComplaints(results);
    } catch (err) {
      console.error(
        "My Complaints API error:",
        err.response?.data || err
      );

      if (err.response?.status === 401) {
        setError(
          "Your session is not authorized. Please sign in again."
        );
      } else if (err.response?.status === 403) {
        setError("You do not have permission to view these complaints.");
      } else {
        setError(
          err.response?.data?.detail ||
            err.message ||
            "Unable to load complaints. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const categories = useMemo(
    () => [
      ...new Set(
        complaints
          .map((complaint) => complaint.category)
          .filter(Boolean)
      ),
    ],
    [complaints]
  );

  const filteredComplaints = useMemo(() => {
    const query = search.trim().toLowerCase();

    return complaints.filter((complaint) => {
      const status = String(complaint.status || "PENDING").toUpperCase();
      const category = String(complaint.category || "").toUpperCase();

      const matchesStatus =
        statusFilter === "ALL" || status === statusFilter;

      const matchesCategory =
        categoryFilter === "ALL" || category === categoryFilter;

      const searchableText = [
        complaint.title,
        complaint.description,
        complaint.area,
        complaint.id,
        complaint.category,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        matchesStatus &&
        matchesCategory &&
        searchableText.includes(query)
      );
    });
  }, [complaints, search, statusFilter, categoryFilter]);

  const stats = useMemo(
    () => ({
      total: complaints.length,
      pending: complaints.filter(
        (item) => String(item.status).toUpperCase() === "PENDING"
      ).length,
      inProgress: complaints.filter(
        (item) => String(item.status).toUpperCase() === "IN_PROGRESS"
      ).length,
      resolved: complaints.filter(
        (item) => String(item.status).toUpperCase() === "RESOLVED"
      ).length,
    }),
    [complaints]
  );

  return (
    <main className="mc-page">
      <div className="mc-container">
        <Link to="/citizen/dashboard" className="mc-back">
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <header className="mc-header">
          <div>
            <span className="mc-eyebrow">CITIZEN SERVICES</span>
            <h1>My Complaints</h1>
            <p>
              Track your reported civic issues and stay updated on their
              progress.
            </p>
          </div>

          <Link to="/citizen/report-problem" className="mc-new-button">
            <Plus size={19} />
            Report a Problem
          </Link>
        </header>

        <section className="mc-stats">
          <article className="mc-stat-card">
            <span className="mc-stat-icon mc-blue">
              <FileText size={21} />
            </span>
            <div>
              <p>Total Complaints</p>
              <strong>{stats.total}</strong>
            </div>
          </article>

          <article className="mc-stat-card">
            <span className="mc-stat-icon mc-amber">
              <Clock size={21} />
            </span>
            <div>
              <p>Pending</p>
              <strong>{stats.pending}</strong>
            </div>
          </article>

          <article className="mc-stat-card">
            <span className="mc-stat-icon mc-purple">
              <RefreshCw size={21} />
            </span>
            <div>
              <p>In Progress</p>
              <strong>{stats.inProgress}</strong>
            </div>
          </article>

          <article className="mc-stat-card">
            <span className="mc-stat-icon mc-green">
              <CheckCircle2 size={21} />
            </span>
            <div>
              <p>Resolved</p>
              <strong>{stats.resolved}</strong>
            </div>
          </article>
        </section>

        <section className="mc-list-card">
          <div className="mc-list-heading">
            <div>
              <h2>Complaint History</h2>
              <p>Search and filter your submissions.</p>
            </div>

            <button
              type="button"
              className="mc-refresh"
              onClick={fetchComplaints}
              disabled={loading}
              aria-label="Refresh complaints"
            >
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>

          <div className="mc-filters">
            <div className="mc-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search complaints..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search complaints"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status === "ALL"
                    ? "All Statuses"
                    : STATUS_LABELS[status]}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="ALL">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category.toUpperCase()}>
                  {category.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="mc-error" role="alert">
              <AlertCircle size={20} />
              <div>
                <strong>Unable to load complaints</strong>
                <p>{error}</p>
                <button type="button" onClick={fetchComplaints}>
                  Try Again
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="mc-loading">
              <LoaderCircle size={30} />
              <p>Loading your complaints...</p>
            </div>
          ) : !error && filteredComplaints.length === 0 ? (
            <div className="mc-empty">
              <div className="mc-empty-icon">
                <FileText size={30} />
              </div>
              <h3>
                {complaints.length === 0
                  ? "No complaints yet"
                  : "No matching complaints"}
              </h3>
              <p>
                {complaints.length === 0
                  ? "Report a civic issue to help improve your community."
                  : "Try changing your search or filters."}
              </p>
              {complaints.length === 0 && (
                <Link
                  to="/citizen/report-problem"
                  className="mc-new-button"
                >
                  <Plus size={18} />
                  Report Your First Problem
                </Link>
              )}
            </div>
          ) : !error ? (
            <div className="mc-table-wrap">
              <table className="mc-table">
                <thead>
                  <tr>
                    <th>Complaint</th>
                    <th>Category</th>
                    <th>Location</th>
                    <th>Submitted</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredComplaints.map((complaint) => (
                    <tr key={complaint.id}>
                      <td>
                        <div className="mc-complaint-title">
                          {complaint.title || "Untitled complaint"}
                        </div>
                        <div className="mc-complaint-id">
                          ID: #{complaint.id}
                        </div>
                      </td>

                      <td>
                        <span className="mc-category">
                          {String(complaint.category || "OTHER").replaceAll(
                            "_",
                            " "
                          )}
                        </span>
                      </td>

                      <td>
                        <span className="mc-location">
                          <MapPin size={15} />
                          {complaint.area || "Not provided"}
                        </span>
                      </td>

                      <td>
                        {formatDate(
                          complaint.created_at ||
                            complaint.created ||
                            complaint.submitted_at
                        )}
                      </td>

                      <td>
                        <StatusBadge status={complaint.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <p className="mc-result-count">
                Showing {filteredComplaints.length} of {complaints.length}{" "}
                complaints
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
