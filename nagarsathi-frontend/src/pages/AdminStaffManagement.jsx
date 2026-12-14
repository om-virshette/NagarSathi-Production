
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  UserPlus,
  Users,
  Search,
  RefreshCw,
  Trash2,
  UserCheck,
  UserX,
  ShieldCheck,
  AlertCircle,
  X,
  Eye,
  EyeOff,
} from "lucide-react";

import api from "../api/axios";
import { getCurrentUser, logoutUser } from "../api/auth";
import "../styles/admin-staff-management.css";

const STAFF_URL = "accounts/staff/";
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

export default function AdminStaffManagement() {
  const [staff, setStaff] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
        setError("Access denied. Only administrators can manage staff.");
        return;
      }

      setIsAdmin(true);

      const [staffResult, departmentResult] = await Promise.all([
        api.get(STAFF_URL),
        api.get(DEPARTMENTS_URL),
      ]);

      const staffData = staffResult.data;
      const departmentData = departmentResult.data;

      setStaff(
        Array.isArray(staffData)
          ? staffData
          : staffData.results || []
      );

      setDepartments(
        Array.isArray(departmentData)
          ? departmentData
          : departmentData.results || []
      );
    } catch (err) {
      const status = err.response?.status;

      if (status === 401) {
        logoutUser();
        window.location.href = "/login";
        return;
      }

      setError(
        err.response?.data?.detail ||
          "Unable to load staff or departments. Check your Django API endpoints."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleAddStaff = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.department) {
      setError("Please select a department.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        department: Number(form.department),
      };

      const response = await api.post(STAFF_URL, payload);
      const createdStaff = response.data;

      setStaff((previous) => [
        ...previous,
        createdStaff,
      ]);

      setForm(EMPTY_FORM);
      setShowForm(false);
      setShowPassword(false);
      setSuccess("Staff account created successfully.");
    } catch (err) {
      const data = err.response?.data;

      if (data && typeof data === "object") {
        const messages = Object.entries(data)
          .map(([field, value]) => {
            const detail = Array.isArray(value)
              ? value.join(", ")
              : typeof value === "string"
                ? value
                : JSON.stringify(value);

            return `${field}: ${detail}`;
          })
          .join(" | ");

        setError(messages || "Unable to create staff account.");
      } else {
        setError("Unable to create staff account. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (member) => {
    setError("");
    setSuccess("");
    setActionId(member.id);

    try {
      const response = await api.patch(
        `${STAFF_URL}${member.id}/`,
        { is_active: !member.is_active }
      );

      setStaff((previous) =>
        previous.map((item) =>
          item.id === member.id
            ? { ...item, ...response.data }
            : item
        )
      );

      setSuccess(
        `${member.username} has been ${
          !member.is_active ? "activated" : "deactivated"
        }.`
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update the staff account status."
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDeleteStaff = async (member) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete staff account "${member.username}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setActionId(member.id);

    try {
      await api.delete(`${STAFF_URL}${member.id}/`);

      setStaff((previous) =>
        previous.filter((item) => item.id !== member.id)
      );

      setSuccess(
        `Staff account "${member.username}" deleted successfully.`
      );
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.detail ||
          (typeof data === "object" && data
            ? Object.entries(data)
                .map(([field, value]) =>
                  `${field}: ${
                    Array.isArray(value)
                      ? value.join(", ")
                      : String(value)
                  }`
                )
                .join(" | ")
            : "Unable to delete this staff account. It may be linked to protected records.")
      );
    } finally {
      setActionId(null);
    }
  };

  const filteredStaff = staff.filter((member) => {
    const query = search.toLowerCase();

    return [
      member.username,
      member.first_name,
      member.last_name,
      member.email,
      member.phone,
      member.department_name,
      member.employee_id,
    ]
      .filter(Boolean)
      .some((value) =>
        String(value).toLowerCase().includes(query)
      );
  });

  const activeCount = staff.filter(
    (member) => member.is_active
  ).length;

  const inactiveCount = staff.length - activeCount;

  if (!loading && !isAdmin) {
    return (
      <main className="asm-page">
        <section className="asm-message asm-error">
          <ShieldCheck size={24} />
          <p>
            {error || "Only administrators can access this page."}
          </p>
          <button
            type="button"
            onClick={() => (window.location.href = "/login")}
          >
            Back to Login
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="asm-page">
      <header className="asm-header">
        <div className="asm-heading">
          <div className="asm-heading-icon">
            <Users size={26} />
          </div>

          <div>
            <p className="asm-eyebrow">NAGARSATHI ADMIN PANEL</p>
            <h1>Staff Management</h1>
            <p className="asm-subtitle">
              Create, manage, activate, and remove department staff accounts.
            </p>
          </div>
        </div>

        <div className="asm-header-actions">
          <button
            type="button"
            className="asm-btn asm-btn-secondary"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

<button
  type="button"
  className="asm-btn asm-btn-secondary"
  onClick={() => {
    window.location.href = "/admin/dashboard";
  }}
>
  <ArrowLeft size={17} />
  Back to Dashboard
</button>

          <button
            type="button"
            className="asm-btn asm-btn-primary"
            onClick={() => {
              setError("");
              setSuccess("");
              setShowForm((previous) => !previous);
            }}
          >
            {showForm ? <X size={17} /> : <UserPlus size={17} />}
            {showForm ? "Close Form" : "Add Staff"}
          </button>
        </div>
      </header>

      {error && (
        <div className="asm-message asm-error" role="alert">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button
            type="button"
            className="asm-message-close"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="asm-message asm-success" role="status">
          <ShieldCheck size={19} />
          <span>{success}</span>
          <button
            type="button"
            className="asm-message-close"
            onClick={() => setSuccess("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="asm-stats">
        <article className="asm-stat-card">
          <div className="asm-stat-icon asm-stat-blue">
            <Users size={22} />
          </div>
          <div>
            <p>Total Staff</p>
            <h2>{staff.length}</h2>
          </div>
        </article>

        <article className="asm-stat-card">
          <div className="asm-stat-icon asm-stat-green">
            <UserCheck size={22} />
          </div>
          <div>
            <p>Active Staff</p>
            <h2>{activeCount}</h2>
          </div>
        </article>

        <article className="asm-stat-card">
          <div className="asm-stat-icon asm-stat-red">
            <UserX size={22} />
          </div>
          <div>
            <p>Inactive Staff</p>
            <h2>{inactiveCount}</h2>
          </div>
        </article>

        <article className="asm-stat-card">
          <div className="asm-stat-icon asm-stat-purple">
            <ShieldCheck size={22} />
          </div>
          <div>
            <p>Departments</p>
            <h2>{departments.length}</h2>
          </div>
        </article>
      </section>

      {showForm && (
        <section className="asm-panel asm-form-panel">
          <div className="asm-panel-heading">
            <div>
              <h2>Create Staff Account</h2>
              <p>
                Assign the new staff member to a department.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddStaff}>
            <div className="asm-form-grid">
              <label className="asm-field">
                <span>Username *</span>
                <input
                  name="username"
                  value={form.username}
                  onChange={handleFormChange}
                  required
                  autoComplete="off"
                  placeholder="e.g. road_staff03"
                />
              </label>

              <label className="asm-field">
                <span>Employee ID *</span>
                <input
                  name="employee_id"
                  value={form.employee_id}
                  onChange={handleFormChange}
                  required
                  placeholder="e.g. PCMC-S003"
                />
              </label>

              <label className="asm-field">
                <span>First Name *</span>
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={handleFormChange}
                  required
                  placeholder="First name"
                />
              </label>

              <label className="asm-field">
                <span>Last Name *</span>
                <input
                  name="last_name"
                  value={form.last_name}
                  onChange={handleFormChange}
                  required
                  placeholder="Last name"
                />
              </label>

              <label className="asm-field">
                <span>Email *</span>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleFormChange}
                  required
                  placeholder="staff@example.com"
                />
              </label>

              <label className="asm-field">
                <span>Phone *</span>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleFormChange}
                  required
                  placeholder="Phone number"
                />
              </label>

              <label className="asm-field">
                <span>Department *</span>
                <select
                  name="department"
                  value={form.department}
                  onChange={handleFormChange}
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

              <label className="asm-field">
                <span>Password *</span>
                <div className="asm-password-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleFormChange}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </label>
            </div>

            <div className="asm-form-actions">
              <button
                type="button"
                className="asm-btn asm-btn-secondary"
                onClick={() => {
                  setShowForm(false);
                  setForm(EMPTY_FORM);
                  setShowPassword(false);
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="asm-btn asm-btn-primary"
                disabled={saving}
              >
                <UserPlus size={17} />
                {saving ? "Creating..." : "Create Staff"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="asm-panel">
        <div className="asm-panel-heading asm-list-heading">
          <div>
            <h2>Department Staff</h2>
            <p>
              {filteredStaff.length} staff member
              {filteredStaff.length === 1 ? "" : "s"} found
            </p>
          </div>

          <div className="asm-search">
            <Search size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search staff..."
              aria-label="Search staff"
            />
          </div>
        </div>

        {loading ? (
          <div className="asm-empty">
            <RefreshCw size={25} className="asm-loading-icon" />
            <p>Loading staff records...</p>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="asm-empty">
            <Users size={32} />
            <h3>No staff found</h3>
            <p>
              {search
                ? "Try a different search term."
                : "Add a staff account to get started."}
            </p>
          </div>
        ) : (
          <div className="asm-table-wrapper">
            <table className="asm-table">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Employee ID</th>
                  <th>Department</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredStaff.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <div className="asm-person">
                        <div className="asm-avatar">
                          {(
                            member.first_name?.[0] ||
                            member.username?.[0] ||
                            "S"
                          ).toUpperCase()}
                        </div>

                        <div>
                          <strong>
                            {[member.first_name, member.last_name]
                              .filter(Boolean)
                              .join(" ") || member.username}
                          </strong>
                          <span>@{member.username}</span>
                        </div>
                      </div>
                    </td>

                    <td>{member.employee_id || "—"}</td>

                    <td>
                      <span className="asm-department">
                        {member.department_name || "Not assigned"}
                      </span>
                    </td>

                    <td>
                      <div className="asm-contact">
                        <span>{member.email || "No email"}</span>
                        <span>{member.phone || "No phone"}</span>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`asm-status ${
                          member.is_active ? "is-active" : "is-inactive"
                        }`}
                      >
                        <span className="asm-status-dot" />
                        {member.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="asm-actions">
                        <button
                          type="button"
                          className={`asm-action-btn ${
                            member.is_active
                              ? "asm-deactivate-btn"
                              : "asm-activate-btn"
                          }`}
                          disabled={actionId === member.id}
                          onClick={() => handleToggleStatus(member)}
                          title={
                            member.is_active
                              ? "Deactivate staff"
                              : "Activate staff"
                          }
                        >
                          {member.is_active ? (
                            <UserX size={16} />
                          ) : (
                            <UserCheck size={16} />
                          )}
                          {member.is_active ? "Deactivate" : "Activate"}
                        </button>

                        <button
                          type="button"
                          className="asm-action-btn asm-delete-btn"
                          disabled={actionId === member.id}
                          onClick={() => handleDeleteStaff(member)}
                          title="Delete staff account"
                        >
                          <Trash2 size={16} />
                          {actionId === member.id ? "Please wait..." : "Delete"}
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

      <footer className="asm-footer">
        <ShieldCheck size={16} />
        Staff account management is restricted to administrators.
      </footer>
    </main>
  );
}
