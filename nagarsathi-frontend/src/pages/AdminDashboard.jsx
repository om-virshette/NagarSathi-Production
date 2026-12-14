import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Menu,
  MapPin,
  LayoutDashboard,
  ClipboardList,
  Building2,
  Users,
  UserRoundCog,
  ShieldCheck,
  LogOut,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Clock3,
  CheckCircle2,
  Activity,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  X,
  FileText,
} from "lucide-react";

import api from "../api/axios";
import { logoutUser } from "../api/auth";
import "../styles/admin-dashboard.css";

function asList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.complaints)) return data.complaints;
  if (Array.isArray(data?.departments)) return data.departments;
  return [];
}

function statusLabel(status) {
  return String(status || "UNKNOWN").replaceAll("_", " ");
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString();
}

function getImageUrl(imagePath) {
  if (!imagePath) return null;

  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://")
  ) {
    return imagePath;
  }

  const baseURL =
    import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8000/api/";

  const serverURL = new URL(baseURL).origin;

  return `${serverURL}${
    imagePath.startsWith("/") ? "" : "/"
  }${imagePath}`;
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profile, setProfile] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(true);

  // Resolution image preview modal
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [imageError, setImageError] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrors([]);

    try {
      const results = await Promise.allSettled([
        api.get("accounts/me/"),
        api.get("complaints/"),
        api.get("departments/"),
      ]);

      const nextErrors = [];

      // Admin profile
      if (results[0].status === "fulfilled") {
        setProfile(results[0].value.data);
      } else {
        setProfile(null);
        nextErrors.push("Could not load admin profile.");
      }

      // Complaints
      if (results[1].status === "fulfilled") {
        setComplaints(asList(results[1].value.data));
      } else {
        setComplaints([]);
        nextErrors.push(
          "Could not load complaints. Check the complaints API."
        );
      }

      // Departments
      if (results[2].status === "fulfilled") {
        setDepartments(asList(results[2].value.data));
      } else {
        setDepartments([]);
        nextErrors.push(
          "Could not load departments. Check the departments API."
        );
      }

      setErrors(nextErrors);
    } catch {
      setErrors([
        "Unable to load dashboard data. Please try again.",
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const signOut = () => {
    logoutUser();
    navigate("/admin", { replace: true });
  };

  const countStatus = (value) =>
    complaints.filter((item) => item.status === value).length;

  const displayName =
    profile?.first_name ||
    profile?.username ||
    "Administrator";

  const recentComplaints = [...complaints]
    .sort(
      (a, b) =>
        new Date(b.created_at || 0) -
        new Date(a.created_at || 0)
    )
    .slice(0, 5);

  const menuItems = [
    {
      label: "Dashboard",
      path: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Complaints",
      path: "/admin/complaints",
      icon: ClipboardList,
    },
    {
      label: "Departments",
      path: "/admin/departments",
      icon: Building2,
    },
    {
      label: "Staff Management",
      path: "/admin/staff",
      icon: Users,
    },
    {
      label: "Worker Management",
      path: "/admin/workers",
      icon: UserRoundCog,
    },
  ];

  const openResolution = (complaint) => {
    setImageError(false);
    setSelectedComplaint(complaint);
  };

  const closeResolution = () => {
    setSelectedComplaint(null);
    setImageError(false);
  };

  return (
    <div
      className={`ad-layout ${
        sidebarOpen ? "" : "ad-sidebar-collapsed"
      }`}
    >
      {/* SIDEBAR */}
      <aside className="ad-sidebar">
        <Link to="/admin/dashboard" className="ad-brand">
          <span className="ad-brand-icon">
            <MapPin size={26} />
          </span>

          <span className="ad-brand-text">
            <strong>NagarSathi</strong>
            <small>Administration</small>
          </span>
        </Link>

        <div className="ad-menu-label">ADMIN MENU</div>

        <nav className="ad-nav">
          {menuItems.map(({ label, path, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className={`ad-nav-link ${
                path === "/admin/dashboard"
                  ? "ad-nav-active"
                  : ""
              }`}
              title={label}
            >
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="ad-sidebar-bottom">
          <div className="ad-user-card">
            <div className="ad-user-avatar">
              {(profile?.username || "A")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="ad-user-info">
              <strong>
                {profile?.username || "Administrator"}
              </strong>
              <span>Administrator</span>
            </div>

            <ShieldCheck
              size={18}
              className="ad-user-shield"
            />
          </div>

          <button className="ad-signout" onClick={signOut}>
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="ad-main">
        <header className="ad-topbar">
          <button
            className="ad-menu-toggle"
            onClick={() =>
              setSidebarOpen((open) => !open)
            }
            aria-label="Toggle navigation"
          >
            <Menu size={22} />
          </button>

          <div className="ad-topbar-right">
            <span className="ad-online-dot" />
            <span>Administration Control Center</span>
          </div>
        </header>

        <main className="ad-content">
          {/* BREADCRUMB */}
          <div className="ad-breadcrumb">
            <span>NagarSathi</span>
            <ChevronRight size={15} />
            <strong>Administration</strong>
          </div>

          {/* PAGE HEADER */}
          <header className="ad-page-header">
            <div>
              <p className="ad-eyebrow">ADMIN PORTAL</p>
              <h1>Admin Dashboard</h1>
              <p>
                Monitor civic complaints, departments, and
                service activity.
              </p>
            </div>

            <button
              className="ad-refresh-button"
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "ad-refreshing" : ""}
              />
              {loading ? "Loading..." : "Refresh"}
            </button>
          </header>

          {/* ERRORS */}
          {errors.length > 0 && (
            <div className="ad-alert" role="alert">
              <AlertCircle size={19} />

              <div>
                {errors.map((message) => (
                  <p key={message}>{message}</p>
                ))}

                {errors.some((message) =>
                  message.includes("profile")
                ) && (
                  <Link to="/admin">
                    Open Admin Login
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* WELCOME CARD */}
          <section className="ad-welcome-card">
            <div className="ad-welcome-copy">
              <span className="ad-welcome-label">
                <ShieldCheck size={15} />
                SYSTEM OVERVIEW
              </span>

              <h2>Welcome back, {displayName}!</h2>

              <p>
                Manage civic services and help your teams
                resolve community issues efficiently.
              </p>

              <Link
                to="/admin/complaints"
                className="ad-primary-button"
              >
                Review Complaints
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="ad-welcome-art">
              <ShieldCheck size={65} strokeWidth={1.5} />
              <span>ADMIN</span>
            </div>
          </section>

          {/* COMPLAINT STATISTICS */}
          <section className="ad-section">
            <div className="ad-section-heading">
              <div>
                <h2>Complaint Overview</h2>
                <p>
                  Current complaint statistics from the backend
                </p>
              </div>

              <span className="ad-live-label">
                <Activity size={14} />
                Live data
              </span>
            </div>

            <div className="ad-stats-grid">
              <article className="ad-stat-card">
                <div className="ad-stat-top">
                  <span>Total Complaints</span>
                  <span className="ad-stat-icon ad-icon-blue">
                    <ClipboardList size={21} />
                  </span>
                </div>

                <strong>
                  {loading ? "—" : complaints.length}
                </strong>

                <small>All reported civic issues</small>
              </article>

              <article className="ad-stat-card">
                <div className="ad-stat-top">
                  <span>Pending</span>
                  <span className="ad-stat-icon ad-icon-amber">
                    <Clock3 size={21} />
                  </span>
                </div>

                <strong>
                  {loading ? "—" : countStatus("PENDING")}
                </strong>

                <small>Awaiting action</small>
              </article>

              <article className="ad-stat-card">
                <div className="ad-stat-top">
                  <span>In Progress</span>
                  <span className="ad-stat-icon ad-icon-indigo">
                    <Activity size={21} />
                  </span>
                </div>

                <strong>
                  {loading ? "—" : countStatus("IN_PROGRESS")}
                </strong>

                <small>Currently being handled</small>
              </article>

              <article className="ad-stat-card">
                <div className="ad-stat-top">
                  <span>Resolved</span>
                  <span className="ad-stat-icon ad-icon-green">
                    <CheckCircle2 size={21} />
                  </span>
                </div>

                <strong>
                  {loading ? "—" : countStatus("RESOLVED")}
                </strong>

                <small>Marked as resolved</small>
              </article>
            </div>
          </section>

          {/* RECENT COMPLAINTS AND SHORTCUTS */}
          <div className="ad-content-grid">
            <section className="ad-panel">
              <div className="ad-panel-header">
                <div>
                  <h2>Recent Complaints</h2>
                  <p>Latest citizen-reported issues</p>
                </div>

                <Link
                  to="/admin/complaints"
                  className="ad-text-link"
                >
                  View all <ArrowRight size={15} />
                </Link>
              </div>

              {loading ? (
                <div className="ad-empty-state">
                  Loading complaints...
                </div>
              ) : recentComplaints.length === 0 ? (
                <div className="ad-empty-state">
                  {errors.length
                    ? "Complaint data is unavailable."
                    : "No complaints have been submitted yet."}
                </div>
              ) : (
                <div className="ad-complaint-list">
                  {recentComplaints.map((item) => {
                    const resolutionImage = getImageUrl(
                      item.resolution_image
                    );

                    return (
                      <article
                        className="ad-complaint-item"
                        key={item.id}
                      >
                        <div className="ad-complaint-main">
                          <span className="ad-complaint-id">
                            #{item.id}
                          </span>

                          <h3>
                            {item.title || "Untitled complaint"}
                          </h3>

                          <p>
                            {item.area || "Area not specified"} ·{" "}
                            {item.category || "Other"}
                          </p>

                          <small>
                            {formatDate(item.created_at)}
                          </small>

                          {/* RESOLUTION IMAGE LINK */}
                          {item.status === "RESOLVED" && (
                            <div className="ad-resolution-link-area">
                              {resolutionImage ? (
                                <button
                                  type="button"
                                  className="ad-resolution-link"
                                  onClick={() =>
                                    openResolution(item)
                                  }
                                >
                                  <ImageIcon size={16} />
                                  View Resolution Image
                                  <ExternalLink size={14} />
                                </button>
                              ) : (
                                <span className="ad-no-resolution">
                                  <ImageIcon size={15} />
                                  No resolution image available
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <span
                          className={`ad-status ad-status-${String(
                            item.status || "unknown"
                          ).toLowerCase()}`}
                        >
                          {statusLabel(item.status)}
                        </span>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* MANAGEMENT SHORTCUTS */}
            <section className="ad-panel">
              <div className="ad-panel-header">
                <div>
                  <h2>Management Shortcuts</h2>
                  <p>
                    Quick access to administration modules
                  </p>
                </div>
              </div>

              <div className="ad-shortcut-list">
                <Link
                  to="/admin/complaints"
                  className="ad-shortcut"
                >
                  <span className="ad-shortcut-icon">
                    <ClipboardList size={21} />
                  </span>

                  <span className="ad-shortcut-content">
                    <strong>Manage Complaints</strong>
                    <small>
                      Review and monitor reported issues
                    </small>
                  </span>

                  <ChevronRight size={18} />
                </Link>

                <Link
                  to="/admin/departments"
                  className="ad-shortcut"
                >
                  <span className="ad-shortcut-icon">
                    <Building2 size={21} />
                  </span>

                  <span className="ad-shortcut-content">
                    <strong>Departments</strong>
                    <small>
                      {departments.length} departments loaded
                    </small>
                  </span>

                  <ChevronRight size={18} />
                </Link>

                <Link
                  to="/admin/staff"
                  className="ad-shortcut"
                >
                  <span className="ad-shortcut-icon">
                    <Users size={21} />
                  </span>

                  <span className="ad-shortcut-content">
                    <strong>Staff Management</strong>
                    <small>Manage department staff</small>
                  </span>

                  <ChevronRight size={18} />
                </Link>

                <Link
                  to="/admin/workers"
                  className="ad-shortcut"
                >
                  <span className="ad-shortcut-icon">
                    <UserRoundCog size={21} />
                  </span>

                  <span className="ad-shortcut-content">
                    <strong>Worker Management</strong>
                    <small>
                      View workers and assignments
                    </small>
                  </span>

                  <ChevronRight size={18} />
                </Link>
              </div>
            </section>
          </div>

          {/* FOOTER */}
          <footer className="ad-footer">
            <ShieldCheck size={16} />
            NagarSathi Administration · Civic service
            monitoring portal
          </footer>
        </main>
      </div>

      {/* RESOLUTION IMAGE MODAL */}
      {selectedComplaint && (
        <div
          className="ad-resolution-overlay"
          onClick={closeResolution}
        >
          <section
            className="ad-resolution-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ad-resolution-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="ad-resolution-modal-header">
              <div>
                <span className="ad-eyebrow">
                  COMPLAINT #{selectedComplaint.id}
                </span>

                <h2 id="ad-resolution-title">
                  Worker Resolution Evidence
                </h2>
              </div>

              <button
                type="button"
                className="ad-resolution-close"
                onClick={closeResolution}
                aria-label="Close resolution image"
              >
                <X size={21} />
              </button>
            </header>

            <div className="ad-resolution-modal-body">
              <h3>
                {selectedComplaint.title ||
                  "Untitled complaint"}
              </h3>

              <p>
                <strong>Status:</strong>{" "}
                {statusLabel(selectedComplaint.status)}
              </p>

              {/* Original citizen image */}
              {selectedComplaint.image && (
                <div className="ad-evidence-block">
                  <h4>
                    <ImageIcon size={17} />
                    Original Citizen Image
                  </h4>

                  <img
                    src={getImageUrl(selectedComplaint.image)}
                    alt="Original citizen complaint"
                    className="ad-evidence-image"
                  />

                  <a
                    href={getImageUrl(selectedComplaint.image)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ad-resolution-link"
                  >
                    Open Original Image
                    <ExternalLink size={15} />
                  </a>
                </div>
              )}

              {/* Worker's resolution image */}
              {selectedComplaint.resolution_image && (
                <div className="ad-evidence-block ad-worker-evidence">
                  <h4>
                    <CheckCircle2 size={17} />
                    Worker's Resolution Image
                  </h4>

                  {imageError ? (
                    <p className="ad-no-resolution">
                      The image could not be loaded. Open the
                      image link to check whether the file is
                      accessible.
                    </p>
                  ) : (
                    <img
                      src={getImageUrl(
                        selectedComplaint.resolution_image
                      )}
                      alt="Worker's resolution evidence"
                      className="ad-evidence-image"
                      onError={() => setImageError(true)}
                    />
                  )}

                  <a
                    href={getImageUrl(
                      selectedComplaint.resolution_image
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ad-resolution-link"
                  >
                    Open Resolution Image
                    <ExternalLink size={15} />
                  </a>
                </div>
              )}

              {/* Resolution notes */}
              {selectedComplaint.resolution_notes && (
                <div className="ad-resolution-notes">
                  <h4>
                    <FileText size={17} />
                    Resolution Notes
                  </h4>

                  <p>{selectedComplaint.resolution_notes}</p>
                </div>
              )}

              {selectedComplaint.resolution_worker_name && (
                <p className="ad-resolution-worker">
                  <strong>Resolved by:</strong>{" "}
                  {selectedComplaint.resolution_worker_name}
                </p>
              )}

              {!selectedComplaint.resolution_image && (
                <div className="ad-no-resolution-message">
                  <AlertCircle size={19} />
                  The API has not provided a worker resolution
                  image for this complaint.
                </div>
              )}
            </div>

            <footer className="ad-resolution-modal-footer">
              <button
                type="button"
                onClick={closeResolution}
                className="ad-resolution-done"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}