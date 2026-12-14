
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  CheckCircle2,
  Clock,
  AlertCircle,
  MapPin,
  Menu,
  X,
  LogOut,
  RefreshCw,
  UserRound,
  FileWarning,
  ArrowRight,
} from "lucide-react";

import api from "../api/axios";
import "../styles/citizen-dashboard.css";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    path: "/citizen/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Report a Problem",
    path: "/citizen/report-problem",
    icon: PlusCircle,
  },
  {
    label: "My Complaints",
    path: "/citizen/my-complaints",
    icon: ClipboardList,
  },
  {
    label: "My Profile",
    path: "/citizen/profile",
    icon: UserRound,
  },
];

const STATUS_LABELS = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
};

function getStatusClass(status) {
  return String(status || "PENDING")
    .toLowerCase()
    .replaceAll("_", "-");
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(error) {
  if (error.response?.status === 401) {
    return "Your session may have expired. Please sign in again.";
  }

  if (error.response?.status === 403) {
    return "You do not have permission to view this information.";
  }

  return (
    error.response?.data?.detail ||
    error.response?.data?.message ||
    "Unable to load information. Please try again."
  );
}

export default function CitizenDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [profileResult, complaintsResult] =
        await Promise.allSettled([
          api.get("accounts/me/"),
          api.get("complaints/"),
        ]);

      if (profileResult.status === "fulfilled") {
        const profile = profileResult.value.data;

        setUser(profile);
        localStorage.setItem("user", JSON.stringify(profile));
      } else if (profileResult.reason.response?.status === 401) {
        setError(getErrorMessage(profileResult.reason));
      }

      if (complaintsResult.status === "fulfilled") {
        const data = complaintsResult.value.data;

        const complaintList = Array.isArray(data)
          ? data
          : Array.isArray(data.results)
            ? data.results
            : [];

        setComplaints(complaintList);
      } else {
        setComplaints([]);

        if (!error) {
          setError(getErrorMessage(complaintsResult.reason));
        }
      }
    } catch {
      setError("Something went wrong while loading your dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  const openPage = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  const firstName =
    user?.first_name ||
    user?.username ||
    "Citizen";

  const avatarLetter = (
    user?.first_name ||
    user?.username ||
    "C"
  )
    .charAt(0)
    .toUpperCase();

  const stats = [
    {
      label: "Total Complaints",
      value: complaints.length,
      icon: ClipboardList,
      className: "total",
    },
    {
      label: "Pending",
      value: complaints.filter(
        (item) => item.status === "PENDING"
      ).length,
      icon: Clock,
      className: "pending",
    },
    {
      label: "In Progress",
      value: complaints.filter(
        (item) => item.status === "IN_PROGRESS"
      ).length,
      icon: AlertCircle,
      className: "progress",
    },
    {
      label: "Resolved",
      value: complaints.filter(
        (item) => item.status === "RESOLVED"
      ).length,
      icon: CheckCircle2,
      className: "resolved",
    },
  ];

  const recentComplaints = [...complaints]
    .sort(
      (a, b) =>
        new Date(b.created_at || b.created || 0) -
        new Date(a.created_at || a.created || 0)
    )
    .slice(0, 5);

  return (
    <div className="cd-page">
      {/* Mobile menu button */}
      <button
        type="button"
        className="cd-mobile-menu"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        onClick={() => setMenuOpen((previous) => !previous)}
      >
        {menuOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Sidebar */}
      <aside
        className={`cd-sidebar ${
          menuOpen ? "cd-sidebar-open" : ""
        }`}
      >
        <div className="cd-brand">
          <div className="cd-brand-icon">
            <MapPin size={25} />
          </div>

          <div className="cd-brand-text">
            <strong>NagarSathi</strong>
            <span>Citizen Portal</span>
          </div>
        </div>

        <div className="cd-sidebar-heading">
          MAIN MENU
        </div>

        <nav className="cd-nav" aria-label="Citizen navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              window.location.pathname === item.path;

            return (
              <button
                key={item.path}
                type="button"
                className={`cd-nav-item ${
                  isActive ? "active" : ""
                }`}
                onClick={() => openPage(item.path)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="cd-sidebar-bottom">
          <button
            type="button"
            className="cd-profile cd-profile-button"
            onClick={() => openPage("/citizen/profile")}
            aria-label="View and edit citizen profile"
          >
            <div className="cd-avatar">
              {avatarLetter}
            </div>

            <div className="cd-profile-text">
              <strong>{firstName}</strong>
              <span>Citizen Account</span>
            </div>
          </button>

          <button
            type="button"
            className="cd-nav-item cd-logout"
            onClick={logout}
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      {menuOpen && (
        <button
          type="button"
          className="cd-overlay"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Main content */}
      <main className="cd-main">
        <header className="cd-topbar">
          <div>
            <div className="cd-breadcrumb">
              Home / Citizen Dashboard
            </div>

            <h1>Citizen Dashboard</h1>

            <p>
              Track complaints and help make your community better.
            </p>
          </div>

          <button
            type="button"
            className="cd-header-profile"
            onClick={() => navigate("/citizen/profile")}
          >
            <div className="cd-avatar cd-header-avatar">
              {avatarLetter}
            </div>

            <div className="cd-header-profile-text">
              <strong>{firstName}</strong>
              <span>Citizen</span>
            </div>
          </button>
        </header>

        {/* Welcome banner */}
        <section className="cd-welcome">
          <div className="cd-welcome-content">
            <span className="cd-welcome-tag">
              YOUR VOICE MATTERS
            </span>

            <h2>
              Welcome back, {firstName}!
            </h2>

            <p>
              Report civic problems, follow their progress, and
              contribute to a cleaner, safer community.
            </p>

            <button
              type="button"
              className="cd-primary-button"
              onClick={() => navigate("/citizen/report-problem")}
            >
              <PlusCircle size={18} />
              Report a Problem
            </button>
          </div>

          <div className="cd-welcome-art">
            <MapPin size={66} strokeWidth={1.4} />
            <span>Building a better community</span>
          </div>
        </section>

        {/* Error notice */}
        {error && (
          <div className="cd-error" role="alert">
            <AlertCircle size={19} />
            <span>{error}</span>

            <button
              type="button"
              onClick={loadDashboard}
            >
              Try again
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="cd-section">
          <div className="cd-section-heading">
            <div>
              <h2>Complaint Overview</h2>
              <p>Summary of your submitted complaints</p>
            </div>

            <button
              type="button"
              className="cd-refresh-button"
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "cd-spinning" : ""}
              />
              Refresh
            </button>
          </div>

          <div className="cd-stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <article
                  className="cd-stat-card"
                  key={stat.label}
                >
                  <div
                    className={`cd-stat-icon ${stat.className}`}
                  >
                    <Icon size={23} />
                  </div>

                  <div className="cd-stat-info">
                    <span>{stat.label}</span>
                    <strong>
                      {loading ? "—" : stat.value}
                    </strong>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Quick actions */}
        <section className="cd-section">
          <div className="cd-section-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Access your citizen services</p>
            </div>
          </div>

          <div className="cd-quick-grid">
            <button
              type="button"
              className="cd-quick-card"
              onClick={() => navigate("/citizen/report-problem")}
            >
              <div className="cd-quick-icon report">
                <PlusCircle size={23} />
              </div>

              <div>
                <strong>Report a Problem</strong>
                <p>Submit a new civic complaint</p>
              </div>

              <ArrowRight size={19} />
            </button>

            <button
              type="button"
              className="cd-quick-card"
              onClick={() => navigate("/citizen/my-complaints")}
            >
              <div className="cd-quick-icon track">
                <ClipboardList size={23} />
              </div>

              <div>
                <strong>My Complaints</strong>
                <p>Check status and updates</p>
              </div>

              <ArrowRight size={19} />
            </button>

            <button
              type="button"
              className="cd-quick-card"
              onClick={() => navigate("/citizen/profile")}
            >
              <div className="cd-quick-icon profile">
                <UserRound size={23} />
              </div>

              <div>
                <strong>My Profile</strong>
                <p>Update your personal details</p>
              </div>

              <ArrowRight size={19} />
            </button>
          </div>
        </section>

        {/* Recent complaints */}
        <section className="cd-section cd-recent-section">
          <div className="cd-section-heading">
            <div>
              <h2>Recent Complaints</h2>
              <p>Your latest reported civic issues</p>
            </div>

            <button
              type="button"
              className="cd-view-all"
              onClick={() => navigate("/citizen/my-complaints")}
            >
              View All
              <ArrowRight size={16} />
            </button>
          </div>

          <div className="cd-table-wrapper">
            <table className="cd-table">
              <thead>
                <tr>
                  <th>Complaint</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="cd-table-message">
                      Loading complaints...
                    </td>
                  </tr>
                ) : recentComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="cd-table-message">
                      <FileWarning
                        size={27}
                        className="cd-empty-icon"
                      />

                      <strong>No complaints yet</strong>

                      <span>
                        Your submitted complaints will appear here.
                      </span>

                      <button
                        type="button"
                        className="cd-empty-button"
                        onClick={() =>
                          navigate("/citizen/report-problem")
                        }
                      >
                        Report your first problem
                      </button>
                    </td>
                  </tr>
                ) : (
                  recentComplaints.map((complaint) => (
                    <tr key={complaint.id}>
                      <td>
                        <strong>
                          {complaint.title ||
                            `Complaint #${complaint.id}`}
                        </strong>
                        <span className="cd-complaint-id">
                          ID: {complaint.id}
                        </span>
                      </td>

                      <td>
                        {complaint.category || "Other"}
                      </td>

                      <td>
                        {complaint.area || "Not specified"}
                      </td>

                      <td>
                        {formatDate(
                          complaint.created_at ||
                          complaint.created
                        )}
                      </td>

                      <td>
                        <span
                          className={`cd-status-badge ${getStatusClass(
                            complaint.status
                          )}`}
                        >
                          {STATUS_LABELS[complaint.status] ||
                            complaint.status ||
                            "Pending"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="cd-footer">
          <span>
            © {new Date().getFullYear()} NagarSathi
          </span>
          <span>Making communities better, together.</span>
        </footer>
      </main>
    </div>
  );
}
