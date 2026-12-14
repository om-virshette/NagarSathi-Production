import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  HardHat,
  RefreshCw,
  Search,
  Plus,
  X,
  LogOut,
  Building2,
  Clock3,
  CheckCircle2,
  AlertCircle,
  Eye,
} from "lucide-react";

import api from "../api/axios";
import { logoutUser, getCurrentUser } from "../api/auth";
import "../styles/staff-dashboard.css";

/* --------------------------------------------------
   HELPER FUNCTIONS
-------------------------------------------------- */

function toList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function getStatus(status) {
  return String(status || "PENDING")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getErrorMessage(err, fallback) {
  const data = err?.response?.data;

  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (typeof data?.message === "string") {
    return data.message;
  }

  if (data && typeof data === "object") {
    const messages = Object.entries(data).map(([key, value]) => {
      const message = Array.isArray(value)
        ? value.join(" ")
        : String(value);

      return `${key}: ${message}`;
    });

    if (messages.length) {
      return messages.join(" ");
    }
  }

  return fallback;
}

/*
  Handles absolute URLs and Django media paths.

  Examples:
  http://127.0.0.1:8000/media/complaints/photo.jpg
  /media/complaints/photo.jpg
  complaints/photo.jpg
*/
function getImageUrl(image) {
  if (!image) return "";

  const imagePath = String(image).trim();

  if (!imagePath) return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(imagePath)) {
    return imagePath;
  }

  const cleanPath = imagePath.replace(/^\/+/, "");

  const mediaPath = cleanPath.startsWith("media/")
    ? cleanPath
    : `media/${cleanPath}`;

  return `http://127.0.0.1:8000/${mediaPath}`;
}

/* --------------------------------------------------
   STAFF DASHBOARD
-------------------------------------------------- */

export default function StaffDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  /* Worker form */
  const [showWorkerForm, setShowWorkerForm] = useState(false);
  const [savingWorker, setSavingWorker] = useState(false);
  const [workerError, setWorkerError] = useState("");

  const [workerForm, setWorkerForm] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    phone: "",
    employee_id: "",
  });

  /* Assignment modal */
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState("");
  const [assigningWorker, setAssigningWorker] = useState(false);
  const [assignmentError, setAssignmentError] = useState("");

  /* Complaint details modal */
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewComplaint, setViewComplaint] = useState(null);

  /* --------------------------------------------------
     LOAD DASHBOARD DATA
  -------------------------------------------------- */

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [userResult, complaintResult, workerResult] =
        await Promise.allSettled([
          getCurrentUser(),
          api.get("complaints/"),
          api.get("workers/"),
        ]);

      if (userResult.status !== "fulfilled") {
        throw userResult.reason;
      }

      const currentUser = userResult.value;

      setUser(currentUser);

      if (currentUser?.role !== "STAFF") {
        logoutUser();
        navigate("/login", { replace: true });
        return;
      }

      if (complaintResult.status === "fulfilled") {
        setComplaints(toList(complaintResult.value.data));
      } else {
        setComplaints([]);

        setError(
          "Could not load complaints. Check your department permissions."
        );
      }

      if (workerResult.status === "fulfilled") {
        setWorkers(toList(workerResult.value.data));
      } else {
        setWorkers([]);
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to load the staff dashboard. Please sign in again if your session has expired."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  /* --------------------------------------------------
     DEPARTMENT AND STATISTICS
  -------------------------------------------------- */

  const departmentName =
    user?.department_name ||
    user?.department?.name ||
    "My Department";

  const pendingCount = complaints.filter(
    (item) => item.status === "PENDING"
  ).length;

  const inProgressCount = complaints.filter(
    (item) => item.status === "IN_PROGRESS"
  ).length;

  const resolvedCount = complaints.filter(
    (item) => item.status === "RESOLVED"
  ).length;

  /* --------------------------------------------------
     SEARCH AND FILTER
  -------------------------------------------------- */

  const filteredComplaints = complaints.filter((complaint) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      String(complaint.title || "")
        .toLowerCase()
        .includes(query) ||
      String(complaint.id || "").includes(query) ||
      String(complaint.category || "")
        .toLowerCase()
        .includes(query) ||
      String(complaint.area || "")
        .toLowerCase()
        .includes(query);

    const matchesStatus =
      statusFilter === "ALL" ||
      String(complaint.status || "").toUpperCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  /* --------------------------------------------------
     WORKER FORM
  -------------------------------------------------- */

  function updateWorkerField(event) {
    const { name, value } = event.target;

    setWorkerForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleCreateWorker(event) {
    event.preventDefault();

    setWorkerError("");
    setNotice("");

    if (
      !workerForm.username.trim() ||
      !workerForm.password ||
      !workerForm.employee_id.trim()
    ) {
      setWorkerError(
        "Username, password, and employee ID are required."
      );

      return;
    }

    setSavingWorker(true);

    try {
      await api.post("workers/", {
        ...workerForm,
        username: workerForm.username.trim(),
        employee_id: workerForm.employee_id.trim(),
        first_name: workerForm.first_name.trim(),
        last_name: workerForm.last_name.trim(),
        email: workerForm.email.trim(),
        phone: workerForm.phone.trim(),
      });

      setShowWorkerForm(false);

      setWorkerForm({
        username: "",
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        phone: "",
        employee_id: "",
      });

      setNotice("Worker account created successfully.");

      await loadDashboard();
    } catch (err) {
      setWorkerError(
        getErrorMessage(
          err,
          "Unable to create worker. Check the submitted details and permissions."
        )
      );
    } finally {
      setSavingWorker(false);
    }
  }

  /* --------------------------------------------------
     WORKER DETAILS
  -------------------------------------------------- */

  function getWorkerProfileId(worker) {
    return (
      worker.worker_id ??
      worker.profile_id ??
      worker.id
    );
  }

  function getWorkerDisplayName(worker) {
    return (
      worker.full_name ||
      `${worker.first_name || ""} ${worker.last_name || ""}`.trim() ||
      worker.username ||
      `Worker ${getWorkerProfileId(worker)}`
    );
  }

  /* --------------------------------------------------
     ASSIGN OR REASSIGN WORKER
  -------------------------------------------------- */

  function openAssignModal(complaint) {
    setSelectedComplaint(complaint);

    const assigned = complaint.assigned_worker;

    const workerId =
      assigned && typeof assigned === "object"
        ? assigned.id
        : assigned;

    setSelectedWorkerId(
      workerId !== null && workerId !== undefined
        ? String(workerId)
        : ""
    );

    setAssignmentError("");
    setShowAssignModal(true);
  }

  async function handleAssignWorker(event) {
    event.preventDefault();

    if (!selectedComplaint || !selectedWorkerId) {
      setAssignmentError("Please select a worker.");
      return;
    }

    setAssigningWorker(true);
    setAssignmentError("");
    setNotice("");

    try {
      await api.patch(
        `complaints/${selectedComplaint.id}/assign/`,
        {
          assigned_worker: Number(selectedWorkerId),
        }
      );

      setShowAssignModal(false);

      setNotice(
        `Worker assigned successfully to complaint #${selectedComplaint.id}.`
      );

      setSelectedComplaint(null);
      setSelectedWorkerId("");

      await loadDashboard();
    } catch (err) {
      setAssignmentError(
        getErrorMessage(
          err,
          "Unable to assign the worker. Check the worker and department."
        )
      );
    } finally {
      setAssigningWorker(false);
    }
  }

  /* --------------------------------------------------
     LOGOUT
  -------------------------------------------------- */

  function handleLogout() {
    logoutUser();
    navigate("/login", { replace: true });
  }

  /* --------------------------------------------------
     DASHBOARD UI
  -------------------------------------------------- */

  return (
    <div className="sd-layout">

      {/* SIDEBAR */}

      <aside className="sd-sidebar">
        <Link to="/staff/dashboard" className="sd-brand">
          <span className="sd-brand-icon">
            <Building2 size={23} />
          </span>

          <span>
            <strong>NagarSathi</strong>
            <small>Staff Portal</small>
          </span>
        </Link>

        <p className="sd-menu-label">WORKSPACE</p>

        <nav className="sd-nav">
          <Link
            to="/staff/dashboard"
            className="sd-nav-link active"
            aria-current="page"
          >
            <LayoutDashboard size={19} />
            Dashboard
          </Link>

          <a
            href="#staff-complaints"
            className="sd-nav-link"
          >
            <ClipboardList size={19} />
            Department Complaints
          </a>

          <a
            href="#staff-workers"
            className="sd-nav-link"
          >
            <HardHat size={19} />
            My Workers
          </a>
        </nav>

        <div className="sd-sidebar-bottom">
          <div className="sd-user-card">
            <span className="sd-avatar">
              {(user?.username || "S")
                .charAt(0)
                .toUpperCase()}
            </span>

            <span className="sd-user-details">
              <strong>
                {user?.username || "Department Staff"}
              </strong>

              <small>Staff Member</small>
            </span>
          </div>

          <button
            type="button"
            className="sd-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="sd-main">

        {/* TOP BAR */}

        <header className="sd-topbar">
          <div>
            <p className="sd-eyebrow">STAFF WORKSPACE</p>
            <h1>Staff Dashboard</h1>
          </div>

          <button
            type="button"
            className="sd-refresh"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        <div className="sd-content">

          {/* WELCOME SECTION */}

          <section className="sd-welcome">
            <div>
              <span className="sd-welcome-label">
                YOUR DEPARTMENT
              </span>

              <h2>
                Welcome back,{" "}
                {user?.first_name ||
                  user?.username ||
                  "Staff"}
              </h2>

              <p>
                Manage department complaints and coordinate
                with your workers.
              </p>

              <div className="sd-department-chip">
                <Building2 size={16} />
                {departmentName}
              </div>
            </div>

            <div className="sd-welcome-icon">
              <Building2 size={54} />
            </div>
          </section>

          {/* ERROR MESSAGE */}

          {error && (
            <div className="sd-alert error" role="alert">
              <AlertCircle size={19} />
              <span>{error}</span>
            </div>
          )}

          {/* SUCCESS MESSAGE */}

          {notice && (
            <div className="sd-alert success" role="status">
              <CheckCircle2 size={19} />

              <span>{notice}</span>

              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss notification"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* STATISTICS */}

          <section className="sd-stats">
            <article className="sd-stat-card">
              <div className="sd-stat-icon blue">
                <ClipboardList size={23} />
              </div>

              <div>
                <p>Total Complaints</p>
                <h3>{complaints.length}</h3>
              </div>
            </article>

            <article className="sd-stat-card">
              <div className="sd-stat-icon amber">
                <Clock3 size={23} />
              </div>

              <div>
                <p>Pending</p>
                <h3>{pendingCount}</h3>
              </div>
            </article>

            <article className="sd-stat-card">
              <div className="sd-stat-icon purple">
                <RefreshCw size={23} />
              </div>

              <div>
                <p>In Progress</p>
                <h3>{inProgressCount}</h3>
              </div>
            </article>

            <article className="sd-stat-card">
              <div className="sd-stat-icon green">
                <CheckCircle2 size={23} />
              </div>

              <div>
                <p>Resolved</p>
                <h3>{resolvedCount}</h3>
              </div>
            </article>
          </section>

          {/* DEPARTMENT COMPLAINTS */}

          <section
            className="sd-panel"
            id="staff-complaints"
          >
            <div className="sd-panel-heading">
              <div>
                <h2>Department Complaints</h2>
                <p>
                  Review complaints available to your department.
                </p>
              </div>

              <span className="sd-count">
                {filteredComplaints.length} records
              </span>
            </div>

            {/* SEARCH AND FILTER */}

            <div className="sd-filters">
              <div className="sd-search">
                <Search size={18} />

                <input
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search complaint, category or area..."
                  aria-label="Search complaints"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value)
                }
                aria-label="Filter complaint status"
              >
                <option value="ALL">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            {/* LOADING */}

            {loading ? (
              <div className="sd-empty">
                <RefreshCw size={26} />
                <p>Loading your department data...</p>
              </div>
            ) : filteredComplaints.length === 0 ? (
              <div className="sd-empty">
                <ClipboardList size={31} />
                <h3>No complaints found</h3>
                <p>
                  There are no matching complaints for the
                  selected filters.
                </p>
              </div>
            ) : (

              /* COMPLAINT TABLE */

              <div className="sd-table-scroll">
                <table className="sd-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Complaint</th>
                      <th>Category</th>
                      <th>Area</th>
                      <th>Assigned Worker</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredComplaints.map((complaint) => {
                      const finalStatus = [
                        "RESOLVED",
                        "REJECTED",
                      ].includes(
                        String(complaint.status || "")
                          .toUpperCase()
                      );

                      const hasWorker =
                        complaint.assigned_worker !== null &&
                        complaint.assigned_worker !== undefined;

                      return (
                        <tr key={complaint.id}>
                          <td>#{complaint.id}</td>

                          <td>
                            <strong className="sd-complaint-title">
                              {complaint.title ||
                                "Untitled complaint"}
                            </strong>
                          </td>

                          <td>
                            {complaint.category || "—"}
                          </td>

                          <td>
                            {complaint.area || "—"}
                          </td>

                          <td>
                            {complaint.assigned_worker_name ||
                              complaint.assigned_worker?.username ||
                              "Unassigned"}
                          </td>

                          <td>
                            <span
                              className={`sd-status sd-status-${String(
                                complaint.status || "PENDING"
                              ).toLowerCase()}`}
                            >
                              {getStatus(complaint.status)}
                            </span>
                          </td>

                          <td>
                            {complaint.created_at
                              ? new Date(
                                  complaint.created_at
                                ).toLocaleDateString("en-IN")
                              : "—"}
                          </td>

                          <td className="sd-action-buttons">
                            <button
                              type="button"
                              className="sd-view-button"
                              onClick={() => {
                                setViewComplaint(complaint);
                                setShowViewModal(true);
                              }}
                            >
                              <Eye size={15} />
                              View
                            </button>

                            <button
                              type="button"
                              className="sd-assign-button"
                              onClick={() =>
                                openAssignModal(complaint)
                              }
                              disabled={finalStatus}
                            >
                              {hasWorker
                                ? "Reassign"
                                : "Assign Worker"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* DEPARTMENT WORKERS */}

          <section
            className="sd-panel sd-workers-panel"
            id="staff-workers"
          >
            <div className="sd-panel-heading">
              <div>
                <h2>Department Workers</h2>
                <p>
                  Manage worker accounts for your department.
                </p>
              </div>

              <button
                type="button"
                className="sd-primary-button"
                onClick={() => {
                  setWorkerError("");
                  setShowWorkerForm(true);
                }}
              >
                <Plus size={18} />
                Add Worker
              </button>
            </div>

            {workers.length === 0 ? (
              <div className="sd-empty compact">
                <HardHat size={30} />
                <h3>No workers available</h3>
                <p>Create a worker account to get started.</p>
              </div>
            ) : (
              <div className="sd-worker-grid">
                {workers.map((worker) => (
                  <article
                    className="sd-worker-card"
                    key={getWorkerProfileId(worker)}
                  >
                    <div className="sd-worker-avatar">
                      {(
                        worker.first_name ||
                        worker.username ||
                        "W"
                      )
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="sd-worker-info">
                      <h3>{getWorkerDisplayName(worker)}</h3>

                      <p>
                        ID:{" "}
                        {worker.employee_id || "Not available"}
                      </p>

                      <p>
                        Username:{" "}
                        {worker.username || "Not available"}
                      </p>

                      <span
                        className={`sd-worker-status ${
                          worker.is_available === false ||
                          worker.is_active === false
                            ? "unavailable"
                            : "available"
                        }`}
                      >
                        {worker.is_active === false
                          ? "Inactive"
                          : worker.is_available === false
                          ? "Unavailable"
                          : "Available"}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* --------------------------------------------------
          CREATE WORKER MODAL
      -------------------------------------------------- */}

      {showWorkerForm && (
        <div
          className="sd-modal-overlay"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !savingWorker
            ) {
              setShowWorkerForm(false);
            }
          }}
        >
          <section
            className="sd-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sd-worker-form-title"
          >
            <header className="sd-modal-header">
              <div>
                <h2 id="sd-worker-form-title">
                  Create Worker Account
                </h2>

                <p>
                  Add a worker to your assigned department.
                </p>
              </div>

              <button
                type="button"
                className="sd-modal-close"
                onClick={() => setShowWorkerForm(false)}
                disabled={savingWorker}
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            </header>

            {workerError && (
              <div className="sd-alert error" role="alert">
                <AlertCircle size={18} />
                <span>{workerError}</span>
              </div>
            )}

            <form
              className="sd-worker-form"
              onSubmit={handleCreateWorker}
            >
              <div className="sd-form-grid">
                <label>
                  Username *
                  <input
                    name="username"
                    value={workerForm.username}
                    onChange={updateWorkerField}
                    autoComplete="username"
                    required
                  />
                </label>

                <label>
                  Employee ID *
                  <input
                    name="employee_id"
                    value={workerForm.employee_id}
                    onChange={updateWorkerField}
                    required
                  />
                </label>

                <label>
                  First Name
                  <input
                    name="first_name"
                    value={workerForm.first_name}
                    onChange={updateWorkerField}
                  />
                </label>

                <label>
                  Last Name
                  <input
                    name="last_name"
                    value={workerForm.last_name}
                    onChange={updateWorkerField}
                  />
                </label>

                <label>
                  Email
                  <input
                    name="email"
                    type="email"
                    value={workerForm.email}
                    onChange={updateWorkerField}
                  />
                </label>

                <label>
                  Phone
                  <input
                    name="phone"
                    type="tel"
                    value={workerForm.phone}
                    onChange={updateWorkerField}
                  />
                </label>
              </div>

              <label className="sd-password-label">
                Temporary Password *
                <input
                  name="password"
                  type="password"
                  value={workerForm.password}
                  onChange={updateWorkerField}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>

              <p className="sd-form-note">
                Department assignment must be enforced by the
                Django backend, not selected by the staff member.
              </p>

              <div className="sd-modal-actions">
                <button
                  type="button"
                  className="sd-secondary-button"
                  onClick={() => setShowWorkerForm(false)}
                  disabled={savingWorker}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="sd-primary-button"
                  disabled={savingWorker}
                >
                  {savingWorker
                    ? "Creating..."
                    : "Create Worker"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* --------------------------------------------------
          ASSIGN WORKER MODAL
      -------------------------------------------------- */}

      {showAssignModal && selectedComplaint && (
        <div
          className="sd-modal-overlay"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !assigningWorker
            ) {
              setShowAssignModal(false);
            }
          }}
        >
          <section
            className="sd-modal sd-assign-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sd-assign-title"
          >
            <header className="sd-modal-header">
              <div>
                <h2 id="sd-assign-title">
                  {selectedComplaint.assigned_worker
                    ? "Reassign Worker"
                    : "Assign Worker"}
                </h2>

                <p>
                  Complaint #{selectedComplaint.id}:{" "}
                  {selectedComplaint.title}
                </p>
              </div>

              <button
                type="button"
                className="sd-modal-close"
                onClick={() => setShowAssignModal(false)}
                disabled={assigningWorker}
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            </header>

            {assignmentError && (
              <div className="sd-alert error" role="alert">
                <AlertCircle size={18} />
                <span>{assignmentError}</span>
              </div>
            )}

            <form
              className="sd-worker-form"
              onSubmit={handleAssignWorker}
            >
              <label>
                Select Department Worker *
                <select
                  value={selectedWorkerId}
                  onChange={(event) =>
                    setSelectedWorkerId(event.target.value)
                  }
                  required
                >
                  <option value="">Choose a worker</option>

                  {workers.map((worker) => {
                    const workerId = getWorkerProfileId(worker);

                    const unavailable =
                      worker.is_available === false ||
                      worker.is_active === false;

                    return (
                      <option
                        key={workerId}
                        value={workerId}
                        disabled={unavailable}
                      >
                        {getWorkerDisplayName(worker)}
                        {worker.is_available === false
                          ? " (Unavailable)"
                          : worker.is_active === false
                          ? " (Inactive)"
                          : ""}
                      </option>
                    );
                  })}
                </select>
              </label>

              {workers.length === 0 && (
                <p className="sd-form-note">
                  No workers were returned by the API. Check the
                  worker list and department permissions.
                </p>
              )}

              <p className="sd-form-note">
                The backend must validate the worker's department
                and availability.
              </p>

              <div className="sd-modal-actions">
                <button
                  type="button"
                  className="sd-secondary-button"
                  onClick={() => setShowAssignModal(false)}
                  disabled={assigningWorker}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="sd-primary-button"
                  disabled={
                    assigningWorker || workers.length === 0
                  }
                >
                  {assigningWorker
                    ? "Assigning..."
                    : "Assign Worker"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* --------------------------------------------------
          VIEW COMPLAINT MODAL
      -------------------------------------------------- */}

      {showViewModal && viewComplaint && (
        <div
          className="sd-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowViewModal(false);
              setViewComplaint(null);
            }
          }}
        >
          <section
            className="sd-modal sd-view-complaint-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sd-view-complaint-title"
          >
            <header className="sd-modal-header">
              <div>
                <h2 id="sd-view-complaint-title">
                  Complaint #{viewComplaint.id}
                </h2>

                <p>Complete complaint information</p>
              </div>

              <button
                type="button"
                className="sd-modal-close"
                onClick={() => {
                  setShowViewModal(false);
                  setViewComplaint(null);
                }}
                aria-label="Close complaint details"
              >
                <X size={20} />
              </button>
            </header>

            <div className="sd-view-complaint-content">

              {/* CITIZEN'S ORIGINAL COMPLAINT PHOTO */}

              <section className="sd-evidence-section">
                <h3>Original Complaint Photo</h3>

                {viewComplaint.image ? (
                  <div className="sd-view-image-wrapper">
                    <img
                      src={getImageUrl(viewComplaint.image)}
                      alt={`Original evidence for complaint ${viewComplaint.id}`}
                      className="sd-view-complaint-image"
                      onError={(event) => {
                        console.error(
                          "Failed to load original complaint image:",
                          event.currentTarget.src
                        );
                      }}
                    />
                  </div>
                ) : (
                  <p className="sd-form-note">
                    No original complaint photo is available.
                  </p>
                )}
              </section>

              {/* WORKER'S RESOLUTION PHOTO */}

              {String(viewComplaint.status || "").toUpperCase() ===
                "RESOLVED" && (
                <section className="sd-resolution-evidence">
                  <h3>Work Completion Photo</h3>

                  {viewComplaint.resolution_image ? (
                    <div className="sd-view-image-wrapper">
                      <img
                        src={getImageUrl(
                          viewComplaint.resolution_image
                        )}
                        alt={`Worker's resolution evidence for complaint ${viewComplaint.id}`}
                        className="sd-view-complaint-image sd-resolution-image"
                        onError={(event) => {
                          console.error(
                            "Failed to load worker resolution image:",
                            event.currentTarget.src
                          );
                        }}
                      />
                    </div>
                  ) : (
                    <p className="sd-form-note">
                      No worker resolution photo was returned
                      by the API.
                    </p>
                  )}

                  {viewComplaint.resolution_worker_name && (
                    <div className="sd-view-detail">
                      <span>Resolved By</span>
                      <strong>
                        {viewComplaint.resolution_worker_name}
                      </strong>
                    </div>
                  )}

                  {viewComplaint.resolution_notes && (
                    <div className="sd-view-detail">
                      <span>Resolution Notes</span>
                      <p>{viewComplaint.resolution_notes}</p>
                    </div>
                  )}
                </section>
              )}

              {/* COMPLAINT DETAILS */}

              <div className="sd-view-detail">
                <span>Complaint Title</span>
                <strong>
                  {viewComplaint.title || "Not provided"}
                </strong>
              </div>

              <div className="sd-view-detail">
                <span>Description</span>
                <p>
                  {viewComplaint.description ||
                    "No description provided."}
                </p>
              </div>

              <div className="sd-view-detail-grid">
                <div className="sd-view-detail">
                  <span>Category</span>
                  <strong>
                    {viewComplaint.category || "Not specified"}
                  </strong>
                </div>

                <div className="sd-view-detail">
                  <span>AI Category</span>
                  <strong>
                    {viewComplaint.ai_category || "Not available"}
                  </strong>
                </div>

                <div className="sd-view-detail">
                  <span>Area</span>
                  <strong>
                    {viewComplaint.area || "Not specified"}
                  </strong>
                </div>

                <div className="sd-view-detail">
                  <span>Status</span>
                  <strong>
                    {getStatus(viewComplaint.status)}
                  </strong>
                </div>

                <div className="sd-view-detail">
                  <span>Assigned Worker</span>
                  <strong>
                    {viewComplaint.assigned_worker_name ||
                      viewComplaint.assigned_worker?.username ||
                      (viewComplaint.assigned_worker
                        ? `Worker #${viewComplaint.assigned_worker}`
                        : "Not assigned")}
                  </strong>
                </div>

                <div className="sd-view-detail">
                  <span>Department</span>
                  <strong>
                    {viewComplaint.department_name ||
                      departmentName ||
                      "Not assigned"}
                  </strong>
                </div>

                <div className="sd-view-detail">
                  <span>Latitude</span>
                  <strong>
                    {viewComplaint.latitude ?? "Not available"}
                  </strong>
                </div>

                <div className="sd-view-detail">
                  <span>Longitude</span>
                  <strong>
                    {viewComplaint.longitude ?? "Not available"}
                  </strong>
                </div>

                <div className="sd-view-detail">
                  <span>Created Date</span>
                  <strong>
                    {viewComplaint.created_at
                      ? new Date(
                          viewComplaint.created_at
                        ).toLocaleString("en-IN")
                      : "Not available"}
                  </strong>
                </div>

                <div className="sd-view-detail">
                  <span>Last Updated</span>
                  <strong>
                    {viewComplaint.updated_at
                      ? new Date(
                          viewComplaint.updated_at
                        ).toLocaleString("en-IN")
                      : "Not available"}
                  </strong>
                </div>
              </div>

              {/* MAP LOCATION */}

              {viewComplaint.latitude != null &&
                viewComplaint.longitude != null && (
                  <a
                    className="sd-view-map-link"
                    href={`https://www.google.com/maps?q=${encodeURIComponent(
                      viewComplaint.latitude
                    )},${encodeURIComponent(
                      viewComplaint.longitude
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View location on Google Maps
                  </a>
                )}

              {/* CLOSE MODAL */}

              <div className="sd-view-modal-actions">
                <button
                  type="button"
                  className="sd-secondary-button"
                  onClick={() => {
                    setShowViewModal(false);
                    setViewComplaint(null);
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}