
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  ArrowLeft,
  Search,
  RefreshCw,
  Trash2,
  UserCheck,
  UserX,
  ShieldCheck,
  AlertCircle,
  X,
} from "lucide-react";

import api from "../api/axios";
import { getCurrentUser, logoutUser } from "../api/auth";
import "../styles/admin-worker-management.css";

const WORKERS_URL = "workers/";
const DEPARTMENTS_URL = "departments/";

const EMPTY_FORM = {
  username: "",
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  password: "",
  department: "",
  employee_id: "",
};

export default function AdminWorkerManagement() {
  const [workers, setWorkers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const user = await getCurrentUser();

      if (user.role !== "ADMIN") {
        setIsAdmin(false);
        setError("Only administrators can manage all workers.");
        return;
      }

      setIsAdmin(true);

      const [workerResponse, departmentResponse] =
        await Promise.all([
          api.get(WORKERS_URL),
          api.get(DEPARTMENTS_URL),
        ]);

      const workerData = workerResponse.data;
      const departmentData = departmentResponse.data;

      setWorkers(
        Array.isArray(workerData)
          ? workerData
          : workerData.results || []
      );

      setDepartments(
        Array.isArray(departmentData)
          ? departmentData
          : departmentData.results || []
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logoutUser();
        window.location.href = "/login";
        return;
      }

      setError(
        err.response?.data?.detail ||
          "Unable to load workers. Verify the worker API endpoint."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleAddWorker = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.department) {
      setError("Please select a department.");
      return;
    }

    setSaving(true);

    try {
      const response = await api.post(WORKERS_URL, {
        ...form,
        department: Number(form.department),
      });

      setWorkers((previous) => [
        ...previous,
        response.data,
      ]);

      setForm(EMPTY_FORM);
      setShowForm(false);
      setSuccess("Worker account created successfully.");
    } catch (err) {
      const data = err.response?.data;

      setError(
        data && typeof data === "object"
          ? Object.entries(data)
              .map(([key, value]) =>
                `${key}: ${
                  Array.isArray(value)
                    ? value.join(", ")
                    : typeof value === "string"
                      ? value
                      : JSON.stringify(value)
                }`
              )
              .join(" | ")
          : "Unable to create worker. Check the backend API."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (worker) => {
    setError("");
    setSuccess("");
    setActionId(worker.id);

    try {
      const response = await api.patch(
        `${WORKERS_URL}${worker.id}/`,
        { is_active: !worker.is_active }
      );

      setWorkers((previous) =>
        previous.map((item) =>
          item.id === worker.id
            ? { ...item, ...response.data }
            : item
        )
      );

      setSuccess(
        `${worker.username} ${
          worker.is_active ? "deactivated" : "activated"
        } successfully.`
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update worker status. Check the backend API."
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDeleteWorker = async (worker) => {
    const confirmed = window.confirm(
      `Permanently delete worker "${worker.username}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setActionId(worker.id);

    try {
      await api.delete(`${WORKERS_URL}${worker.id}/`);

      setWorkers((previous) =>
        previous.filter((item) => item.id !== worker.id)
      );

      setSuccess(
        `Worker "${worker.username}" deleted successfully.`
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to delete worker. Related complaint records may prevent deletion."
      );
    } finally {
      setActionId(null);
    }
  };

  const filteredWorkers = workers.filter((worker) => {
    const query = search.toLowerCase();

    return [
      worker.username,
      worker.first_name,
      worker.last_name,
      worker.email,
      worker.phone,
      worker.department_name,
      worker.employee_id,
    ]
      .filter(Boolean)
      .some((value) =>
        String(value).toLowerCase().includes(query)
      );
  });

  const activeCount = workers.filter(
    (worker) => worker.is_active
  ).length;

  const inactiveCount = workers.length - activeCount;

  const availableCount = workers.filter(
    (worker) => worker.is_available
  ).length;

  if (!loading && !isAdmin) {
    return (
      <main className="awm-page">
        <div className="awm-alert awm-error">
          <ShieldCheck size={20} />
          <span>
            {error || "Administrator access is required."}
          </span>
        </div>
      </main>
    );
  }

  return (
    <main className="awm-page">
      <header className="awm-header">
        <div className="awm-title-group">
          <div className="awm-title-icon">
            <Users size={26} />
          </div>

          <div>
            <p className="awm-eyebrow">NAGARSATHI ADMIN PANEL</p>
            <h1>Worker Management</h1>
            <p className="awm-subtitle">
              Manage municipal workers across all departments.
            </p>
          </div>
        </div>

        <div className="awm-header-actions">
          <button
            type="button"
            className="awm-btn awm-btn-light"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

<button
  type="button"
  className="awm-btn awm-btn-secondary"
  onClick={() => {
    window.location.href = "/admin/dashboard";
  }}
>
  <ArrowLeft size={17} />
  Back to Dashboard
</button>

          <button
            type="button"
            className="awm-btn awm-btn-primary"
            onClick={() => {
              setError("");
              setSuccess("");
              setShowForm((previous) => !previous);
            }}
          >
            {showForm ? <X size={17} /> : <UserPlus size={17} />}
            {showForm ? "Close Form" : "Add Worker"}
          </button>
        </div>
      </header>

      {error && (
        <div className="awm-alert awm-error" role="alert">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="awm-alert awm-success" role="status">
          <ShieldCheck size={19} />
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="awm-stats">
        <article className="awm-stat-card">
          <div className="awm-stat-icon awm-blue">
            <Users size={22} />
          </div>
          <div>
            <p>Total Workers</p>
            <h2>{workers.length}</h2>
          </div>
        </article>

        <article className="awm-stat-card">
          <div className="awm-stat-icon awm-green">
            <UserCheck size={22} />
          </div>
          <div>
            <p>Active Workers</p>
            <h2>{activeCount}</h2>
          </div>
        </article>

        <article className="awm-stat-card">
          <div className="awm-stat-icon awm-red">
            <UserX size={22} />
          </div>
          <div>
            <p>Inactive Workers</p>
            <h2>{inactiveCount}</h2>
          </div>
        </article>

        <article className="awm-stat-card">
          <div className="awm-stat-icon awm-purple">
            <ShieldCheck size={22} />
          </div>
          <div>
            <p>Available Workers</p>
            <h2>{availableCount}</h2>
          </div>
        </article>
      </section>

      {showForm && (
        <section className="awm-panel">
          <div className="awm-panel-heading">
            <div>
              <h2>Create Worker Account</h2>
              <p>Assign a worker to a municipal department.</p>
            </div>
          </div>

          <form className="awm-form" onSubmit={handleAddWorker}>
            <div className="awm-form-grid">
              <label className="awm-field">
                Username *
                <input
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  required
                  placeholder="e.g. road_worker03"
                />
              </label>

              <label className="awm-field">
                Employee ID *
                <input
                  name="employee_id"
                  value={form.employee_id}
                  onChange={handleChange}
                  required
                  placeholder="e.g. PCMC-W003"
                />
              </label>

              <label className="awm-field">
                First Name *
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                  required
                  placeholder="First name"
                />
              </label>

              <label className="awm-field">
                Last Name *
                <input
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                  required
                  placeholder="Last name"
                />
              </label>

              <label className="awm-field">
                Email
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="worker@example.com"
                />
              </label>

              <label className="awm-field">
                Phone
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Phone number"
                />
              </label>

              <label className="awm-field">
                Department *
                <select
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select department</option>
                  {departments
                    .filter((department) => department.is_active !== false)
                    .map((department) => (
                      <option
                        key={department.id}
                        value={department.id}
                      >
                        {department.name}
                      </option>
                    ))}
                </select>
              </label>

              <label className="awm-field">
                Temporary Password *
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  minLength={8}
                  autoComplete="new-password"
                  required
                  placeholder="Minimum 8 characters"
                />
              </label>
            </div>

            <div className="awm-form-actions">
              <button
                type="button"
                className="awm-btn awm-btn-light"
                onClick={() => {
                  setShowForm(false);
                  setForm(EMPTY_FORM);
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="awm-btn awm-btn-primary"
                disabled={saving}
              >
                <UserPlus size={17} />
                {saving ? "Creating..." : "Create Worker"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="awm-panel">
        <div className="awm-panel-heading awm-list-heading">
          <div>
            <h2>All Workers</h2>
            <p>
              {filteredWorkers.length} worker
              {filteredWorkers.length === 1 ? "" : "s"} found
            </p>
          </div>

          <div className="awm-search">
            <Search size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search workers..."
              aria-label="Search workers"
            />
          </div>
        </div>

        {loading ? (
          <div className="awm-empty">
            <RefreshCw size={25} className="awm-spin" />
            <p>Loading workers...</p>
          </div>
        ) : filteredWorkers.length === 0 ? (
          <div className="awm-empty">
            <Users size={32} />
            <h3>No workers found</h3>
            <p>
              {search
                ? "Try another search term."
                : "Workers will appear here when available."}
            </p>
          </div>
        ) : (
          <div className="awm-table-wrapper">
            <table className="awm-table">
              <thead>
                <tr>
                  <th>Worker</th>
                  <th>Employee ID</th>
                  <th>Department</th>
                  <th>Contact</th>
                  <th>Availability</th>
                  <th>Account Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredWorkers.map((worker) => (
                  <tr key={worker.id}>
                    <td>
                      <div className="awm-person">
                        <div className="awm-avatar">
                          {(
                            worker.first_name?.[0] ||
                            worker.username?.[0] ||
                            "W"
                          ).toUpperCase()}
                        </div>
                        <div>
                          <strong>
                            {[worker.first_name, worker.last_name]
                              .filter(Boolean)
                              .join(" ") || worker.username}
                          </strong>
                          <span>@{worker.username}</span>
                        </div>
                      </div>
                    </td>

                    <td>{worker.employee_id || "—"}</td>

                    <td>
                      <span className="awm-department">
                        {worker.department_name || "Not assigned"}
                      </span>
                    </td>

                    <td>
                      <div className="awm-contact">
                        <span>{worker.email || "No email"}</span>
                        <span>{worker.phone || "No phone"}</span>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`awm-badge ${
                          worker.is_available
                            ? "awm-available"
                            : "awm-unavailable"
                        }`}
                      >
                        {worker.is_available ? "Available" : "Unavailable"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`awm-badge ${
                          worker.is_active
                            ? "awm-active"
                            : "awm-inactive"
                        }`}
                      >
                        {worker.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="awm-actions">
                        <button
                          type="button"
                          className={`awm-action-btn ${
                            worker.is_active
                              ? "awm-deactivate"
                              : "awm-activate"
                          }`}
                          disabled={actionId === worker.id}
                          onClick={() => handleToggleStatus(worker)}
                        >
                          {worker.is_active ? (
                            <UserX size={15} />
                          ) : (
                            <UserCheck size={15} />
                          )}
                          {worker.is_active ? "Deactivate" : "Activate"}
                        </button>

                        <button
                          type="button"
                          className="awm-action-btn awm-delete"
                          disabled={actionId === worker.id}
                          onClick={() => handleDeleteWorker(worker)}
                        >
                          <Trash2 size={15} />
                          {actionId === worker.id ? "Please wait..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="awm-footer">
        <ShieldCheck size={16} />
        Worker administration is restricted to authorized administrators.
      </footer>
    </main>
  );
}
