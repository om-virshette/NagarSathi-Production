import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  XCircle,
  AlertCircle,
  LayoutDashboard,
  ClipboardList,
  Users,
  HardHat,
  LogOut,
} from "lucide-react";
import { Link } from "react-router-dom";

import api from "../api/axios";
import { logoutUser } from "../api/auth";
import "../styles/admin-departments.css";

const emptyForm = {
  name: "",
  description: "",
  is_active: true,
};

function getDepartments(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

export default function AdminDepartments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("departments/");
      setDepartments(getDepartments(response.data));
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Unable to load departments. Please check your connection and permissions."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const filteredDepartments = departments.filter((department) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      String(department.name || "").toLowerCase().includes(searchText) ||
      String(department.description || "").toLowerCase().includes(searchText) ||
      String(department.id).includes(searchText);

    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && department.is_active) ||
      (statusFilter === "INACTIVE" && !department.is_active);

    return matchesSearch && matchesStatus;
  });

  const activeCount = departments.filter((item) => item.is_active).length;
  const inactiveCount = departments.length - activeCount;

  function openAddModal() {
    setEditingDepartment(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEditModal(department) {
    setEditingDepartment(department);
    setForm({
      name: department.name || "",
      description: department.description || "",
      is_active: Boolean(department.is_active),
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setEditingDepartment(null);
    setForm({ ...emptyForm });
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter a department name.");
      return;
    }

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      is_active: form.is_active,
    };

    try {
      if (editingDepartment) {
        await api.patch(`departments/${editingDepartment.id}/`, payload);
        setSuccess("Department updated successfully.");
      } else {
        await api.post("departments/", payload);
        setSuccess("Department added successfully.");
      }

      setModalOpen(false);
      setEditingDepartment(null);
      setForm({ ...emptyForm });
      await loadDepartments();
    } catch (err) {
      const data = err?.response?.data;
      const message =
        data?.detail ||
        data?.message ||
        (data && typeof data === "object"
          ? Object.entries(data)
              .map(([field, messages]) => {
                const text = Array.isArray(messages)
                  ? messages.join(" ")
                  : String(messages);
                return `${field}: ${text}`;
              })
              .join(" ")
          : "") ||
        "Unable to save the department. Please try again.";

      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`departments/${deleteTarget.id}/`);
      setDeleteTarget(null);
      setSuccess("Department deleted successfully.");
      await loadDepartments();
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Unable to delete this department. It may have linked complaints or staff."
      );
      setDeleteTarget(null);
    }
  }

  function handleLogout() {
    logoutUser();
    window.location.href = "/admin";
  }

  return (
    <div className="adp-layout">
      <aside className="adp-sidebar">
        <Link to="/admin/dashboard" className="adp-brand">
          <span className="adp-brand-icon">
            <Building2 size={24} />
          </span>
          <span>
            <strong>NagarSathi</strong>
            <small>Administration</small>
          </span>
        </Link>

        <p className="adp-menu-label">MAIN MENU</p>

        <nav className="adp-nav">
          <Link to="/admin/dashboard" className="adp-nav-link">
            <LayoutDashboard size={19} />
            Dashboard
          </Link>

          <Link to="/admin/complaints" className="adp-nav-link">
            <ClipboardList size={19} />
            Complaints
          </Link>

          <Link
            to="/admin/departments"
            className="adp-nav-link active"
            aria-current="page"
          >
            <Building2 size={19} />
            Departments
          </Link>

          <Link to="/admin/staff" className="adp-nav-link">
            <Users size={19} />
            Staff Management
          </Link>

          <Link to="/admin/workers" className="adp-nav-link">
            <HardHat size={19} />
            Worker Management
          </Link>
        </nav>

        <div className="adp-sidebar-bottom">
          <div className="adp-admin-card">
            <span className="adp-admin-avatar">A</span>
            <span>
              <strong>Administrator</strong>
              <small>System Admin</small>
            </span>
          </div>

          <button
            type="button"
            className="adp-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="adp-main">
        <header className="adp-topbar">
          <div>
            <span className="adp-topbar-label">ADMINISTRATION</span>
            <h1>Department Management</h1>
          </div>

          <button
            type="button"
            className="adp-refresh-button"
            onClick={loadDepartments}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        <section className="adp-content">
          <div className="adp-breadcrumb">
            Dashboard <span>/</span> Departments
          </div>

          <div className="adp-page-heading">
            <div>
              <h2>Departments</h2>
              <p>
                Create and manage the civic departments that handle public
                complaints.
              </p>
            </div>

            <button
              type="button"
              className="adp-primary-button"
              onClick={openAddModal}
            >
              <Plus size={19} />
              Add Department
            </button>
          </div>

          {success && (
            <div className="adp-alert adp-alert-success" role="status">
              <CheckCircle2 size={19} />
              <span>{success}</span>
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => setSuccess("")}
              >
                <X size={17} />
              </button>
            </div>
          )}

          {error && !modalOpen && (
            <div className="adp-alert adp-alert-error" role="alert">
              <AlertCircle size={19} />
              <span>{error}</span>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={17} />
              </button>
            </div>
          )}

          <div className="adp-stats-grid">
            <article className="adp-stat-card">
              <div className="adp-stat-icon blue">
                <Building2 size={22} />
              </div>
              <div>
                <p>Total Departments</p>
                <h3>{departments.length}</h3>
              </div>
            </article>

            <article className="adp-stat-card">
              <div className="adp-stat-icon green">
                <CheckCircle2 size={22} />
              </div>
              <div>
                <p>Active Departments</p>
                <h3>{activeCount}</h3>
              </div>
            </article>

            <article className="adp-stat-card">
              <div className="adp-stat-icon amber">
                <XCircle size={22} />
              </div>
              <div>
                <p>Inactive Departments</p>
                <h3>{inactiveCount}</h3>
              </div>
            </article>
          </div>

          <section className="adp-table-panel">
            <div className="adp-table-heading">
              <div>
                <h3>All Departments</h3>
                <p>Manage department information and availability.</p>
              </div>
              <span className="adp-result-count">
                {filteredDepartments.length} results
              </span>
            </div>

            <div className="adp-filters">
              <div className="adp-search">
                <Search size={19} />
                <input
                  type="search"
                  placeholder="Search by name, ID or description..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search departments"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter by status"
                className="adp-status-filter"
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>

            {loading ? (
              <div className="adp-empty-state">
                <RefreshCw size={28} className="adp-loading-icon" />
                <h3>Loading departments...</h3>
                <p>Please wait while we retrieve the data.</p>
              </div>
            ) : error && departments.length === 0 ? (
              <div className="adp-empty-state">
                <AlertCircle size={30} />
                <h3>Unable to load departments</h3>
                <p>{error}</p>
                <button
                  type="button"
                  className="adp-primary-button"
                  onClick={loadDepartments}
                >
                  Try Again
                </button>
              </div>
            ) : filteredDepartments.length === 0 ? (
              <div className="adp-empty-state">
                <Building2 size={32} />
                <h3>No departments found</h3>
                <p>
                  {search || statusFilter !== "ALL"
                    ? "Try changing your search or filters."
                    : "Add your first department to get started."}
                </p>
                {!search && statusFilter === "ALL" && (
                  <button
                    type="button"
                    className="adp-primary-button"
                    onClick={openAddModal}
                  >
                    <Plus size={18} />
                    Add Department
                  </button>
                )}
              </div>
            ) : (
              <div className="adp-table-scroll">
                <table className="adp-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Department</th>
                      <th>Description</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredDepartments.map((department) => (
                      <tr key={department.id}>
                        <td>
                          <span className="adp-id">
                            #{department.id}
                          </span>
                        </td>

                        <td>
                          <div className="adp-department-name">
                            <span className="adp-department-icon">
                              <Building2 size={18} />
                            </span>
                            <strong>{department.name}</strong>
                          </div>
                        </td>

                        <td className="adp-description">
                          {department.description || "No description"}
                        </td>

                        <td>
                          <span
                            className={`adp-status-badge ${
                              department.is_active ? "active" : "inactive"
                            }`}
                          >
                            <span />
                            {department.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="adp-date">
                          {department.created_at
                            ? new Date(
                                department.created_at
                              ).toLocaleDateString("en-IN")
                            : "—"}
                        </td>

                        <td>
                          <div className="adp-row-actions">
                            <button
                              type="button"
                              className="adp-action-button edit"
                              title="Edit department"
                              aria-label={`Edit ${department.name}`}
                              onClick={() => openEditModal(department)}
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              type="button"
                              className="adp-action-button delete"
                              title="Delete department"
                              aria-label={`Delete ${department.name}`}
                              onClick={() => setDeleteTarget(department)}
                            >
                              <Trash2 size={17} />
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

          <footer className="adp-footer">
            NagarSathi Administration Portal
            <span>Department Management</span>
          </footer>
        </section>
      </main>

      {modalOpen && (
        <div
          className="adp-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="adp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="adp-modal-title"
          >
            <header className="adp-modal-header">
              <div>
                <span className="adp-modal-icon">
                  <Building2 size={22} />
                </span>
                <div>
                  <h2 id="adp-modal-title">
                    {editingDepartment
                      ? "Edit Department"
                      : "Add Department"}
                  </h2>
                  <p>
                    {editingDepartment
                      ? "Update the department details."
                      : "Enter details for the new department."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="adp-modal-close"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            </header>

            {error && (
              <div className="adp-alert adp-alert-error" role="alert">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <form className="adp-modal-form" onSubmit={handleSubmit}>
              <label htmlFor="department-name">
                Department Name <span>*</span>
              </label>
              <input
                id="department-name"
                name="name"
                type="text"
                value={form.name}
                onChange={updateField}
                placeholder="e.g. Road Maintenance"
                maxLength={150}
                required
              />

              <label htmlFor="department-description">
                Description
              </label>
              <textarea
                id="department-description"
                name="description"
                value={form.description}
                onChange={updateField}
                placeholder="Describe the department's responsibilities..."
                rows={4}
              />

              <label className="adp-checkbox-label">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={form.is_active}
                  onChange={updateField}
                />
                <span>Department is active</span>
              </label>

              <div className="adp-modal-actions">
                <button
                  type="button"
                  className="adp-secondary-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="adp-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingDepartment
                      ? "Save Changes"
                      : "Create Department"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="adp-modal-overlay">
          <section
            className="adp-modal adp-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="adp-delete-title"
          >
            <div className="adp-confirm-icon">
              <Trash2 size={25} />
            </div>
            <h2 id="adp-delete-title">Delete Department?</h2>
            <p>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget.name}</strong>? This action may be
              blocked if the department has linked records.
            </p>
            <div className="adp-modal-actions">
              <button
                type="button"
                className="adp-secondary-button"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="adp-danger-button"
                onClick={handleDelete}
              >
                Delete Department
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
