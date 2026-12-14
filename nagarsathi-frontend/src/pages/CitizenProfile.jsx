
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  Phone,
  AtSign,
  MapPin,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import api from "../api/axios";
import "../styles/citizen-profile.css";

const EMPTY_PROFILE = {
  username: "",
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  address: "",
  role: "CITIZEN",
};

export default function CitizenProfile() {
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await api.get("accounts/me/");
        const user = response.data?.user ?? response.data;

        if (!user || !user.username) {
          throw new Error("Invalid profile response from the server.");
        }

        if (active) {
          const profile = {
            username: user.username || "",
            first_name: user.first_name || "",
            last_name: user.last_name || "",
            email: user.email || "",
            phone: user.phone || "",
            address: user.address || "",
            role: user.role || "CITIZEN",
          };

          setForm(profile);
          localStorage.setItem("user", JSON.stringify(user));
        }
      } catch (err) {
        console.error(
          "Profile loading error:",
          err.response?.data || err
        );

        if (active) {
          setError(
            err.response?.status === 401
              ? "Your session has expired. Please sign in again."
              : err.message || "Unable to load your profile."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    };

    try {
      // Django must explicitly support PATCH on accounts/me/.
      const response = await api.patch("accounts/me/", payload);
      const updatedUser = response.data?.user ?? response.data;

      const savedProfile = {
        ...form,
        ...updatedUser,
        ...payload,
        username: updatedUser?.username || form.username,
        role: updatedUser?.role || form.role,
      };

      setForm(savedProfile);
      localStorage.setItem("user", JSON.stringify(savedProfile));

      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      console.error(
        "Profile update error:",
        err.response?.data || err
      );

      const data = err.response?.data;

      if (err.response?.status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else if (err.response?.status === 403) {
        setError("You are not permitted to update this profile.");
      } else if (err.response?.status === 404) {
        setError("The profile API endpoint was not found.");
      } else if (err.response?.status === 405) {
        setError(
          "Profile editing is not enabled. Configure PATCH on the Django profile endpoint."
        );
      } else if (data && typeof data === "object") {
        setError(
          Object.entries(data)
            .map(([key, value]) => {
              const message = Array.isArray(value)
                ? value.join(", ")
                : typeof value === "string"
                  ? value
                  : JSON.stringify(value);

              return `${key}: ${message}`;
            })
            .join(" | ")
        );
      } else {
        setError(
          err.message || "Unable to update your profile. Please try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const initials =
    `${form.first_name[0] || ""}${form.last_name[0] || ""}`.toUpperCase() ||
    form.username[0]?.toUpperCase() ||
    "C";

  return (
    <main className="cp-page">
      <div className="cp-container">
        <Link to="/citizen/dashboard" className="cp-back">
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <header className="cp-heading">
          <span className="cp-eyebrow">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p>
            Manage your personal information and residential address.
          </p>
        </header>

        {loading ? (
          <div className="cp-loading">
            <LoaderCircle size={30} />
            <p>Loading your profile...</p>
          </div>
        ) : (
          <div className="cp-layout">
            <aside className="cp-summary">
              <div className="cp-avatar">{initials}</div>

              <h2>
                {[form.first_name, form.last_name]
                  .filter(Boolean)
                  .join(" ") || form.username}
              </h2>

              <p className="cp-username">@{form.username}</p>

              <span className="cp-role">
                <ShieldCheck size={15} />
                {form.role.replaceAll("_", " ")} ACCOUNT
              </span>

              <div className="cp-summary-note">
                <UserRound size={19} />
                <p>
                  Keep your contact information current so you can receive
                  updates about your civic complaints.
                </p>
              </div>
            </aside>

            <section className="cp-form-card">
              <div className="cp-form-heading">
                <h2>Personal Information</h2>
                <p>Update your details and save your changes.</p>
              </div>

              <form onSubmit={handleSubmit}>
                <label htmlFor="cp-username">Username</label>

                <div className="cp-input-wrap cp-readonly">
                  <AtSign size={18} />
                  <input
                    id="cp-username"
                    value={form.username}
                    readOnly
                  />
                </div>

                <p className="cp-field-note">
                  Username cannot be changed here.
                </p>

                <div className="cp-name-grid">
                  <div>
                    <label htmlFor="cp-first-name">First Name</label>
                    <input
                      id="cp-first-name"
                      name="first_name"
                      type="text"
                      value={form.first_name}
                      onChange={handleChange}
                      maxLength={150}
                      autoComplete="given-name"
                    />
                  </div>

                  <div>
                    <label htmlFor="cp-last-name">Last Name</label>
                    <input
                      id="cp-last-name"
                      name="last_name"
                      type="text"
                      value={form.last_name}
                      onChange={handleChange}
                      maxLength={150}
                      autoComplete="family-name"
                    />
                  </div>
                </div>

                <label htmlFor="cp-email">Email Address</label>

                <div className="cp-input-wrap">
                  <Mail size={18} />
                  <input
                    id="cp-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    autoComplete="email"
                  />
                </div>

                <label htmlFor="cp-phone">Phone Number</label>

                <div className="cp-input-wrap">
                  <Phone size={18} />
                  <input
                    id="cp-phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter your phone number"
                    maxLength={20}
                    autoComplete="tel"
                  />
                </div>

                <label htmlFor="cp-address">Residential Address</label>

                <div className="cp-input-wrap cp-address-wrap">
                  <MapPin size={18} />
                  <textarea
                    id="cp-address"
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Enter house number, street, area, city, state and PIN code"
                    rows={4}
                    maxLength={500}
                  />
                </div>

                {error && (
                  <div className="cp-alert cp-error" role="alert">
                    <AlertCircle size={19} />
                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div className="cp-alert cp-success" role="status">
                    <CheckCircle2 size={19} />
                    <span>{success}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="cp-save"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={18} />
                      Saving Changes...
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      Save Changes
                    </>
                  )}
                </button>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
