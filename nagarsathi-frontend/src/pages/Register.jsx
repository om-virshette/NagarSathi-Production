
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import "../styles/citizen-register.css";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [wakingServer, setWakingServer] = useState(false);

  useEffect(() => {
    if (!loading) {
      setWakingServer(false);
      return;
    }
    const timer = setTimeout(() => setWakingServer(true), 3500);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (error) setError("");
    if (success) setSuccess("");
  };

  const getErrorMessage = (data) => {
    if (!data || typeof data !== "object") {
      return "Registration failed. Please try again.";
    }

    const readMessage = (value) =>
      Array.isArray(value) ? value.join(", ") : String(value);

    // Show the most useful field-specific message first.
    if (data.email) {
      const message = readMessage(data.email);
      if (/already|exists|registered|unique/i.test(message)) {
        return "This email address already exists. Please use another email.";
      }
      return `Email: ${message}`;
    }

    if (data.phone) {
      const message = readMessage(data.phone);
      if (/already|exists|registered|unique/i.test(message)) {
        return "This phone number is already registered. Please use another phone number.";
      }
      return `Phone number: ${message}`;
    }

    if (data.username) {
      const message = readMessage(data.username);
      if (/already|exists|registered|unique/i.test(message)) {
        return "This username already exists. Please choose another username.";
      }
      return `Username: ${message}`;
    }

    return Object.entries(data)
      .map(([field, value]) => `${field}: ${readMessage(value)}`)
      .join(" ");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const username = form.username.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();

    if (!username) {
      setError("Please enter a username.");
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (phone && !/^[+\d\s()-]+$/.test(phone)) {
      setError("Please enter a valid phone number.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        username,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email,
        phone,
        password: form.password,
      };

      await api.post("accounts/register/", payload);

      setSuccess("Registration successful! Redirecting to login...");

      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      if (err.response?.data) {
        setError(getErrorMessage(err.response.data));
      } else if (err.code === "ECONNABORTED") {
        setError(
          "The server took too long to respond (Render free tier cold start). Please wait a moment and try again."
        );
      } else if (err.request) {
        setError(
          "Unable to reach the server right now. If the backend was asleep, please wait a few seconds and try again."
        );
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card register-card">
        <div className="login-brand">
          <h1>NagarSathi</h1>
          <p>Your City. Your Voice. Our Responsibility.</p>
        </div>

        <h2>Create Citizen Account</h2>
        <p className="login-subtitle">
          Register to report and track civic complaints.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="username">Username *</label>
          <input
            id="username"
            name="username"
            value={form.username}
            onChange={handleChange}
            placeholder="Choose a username"
            autoComplete="username"
            required
          />

          <label htmlFor="first_name">First Name</label>
          <input
            id="first_name"
            name="first_name"
            value={form.first_name}
            onChange={handleChange}
            placeholder="Enter first name"
            autoComplete="given-name"
          />

          <label htmlFor="last_name">Last Name</label>
          <input
            id="last_name"
            name="last_name"
            value={form.last_name}
            onChange={handleChange}
            placeholder="Enter last name"
            autoComplete="family-name"
          />

          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Enter your email address"
            autoComplete="email"
          />

          <label htmlFor="phone">Phone Number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            placeholder="Enter phone number"
            autoComplete="tel"
          />

          <label htmlFor="password">Password *</label>
          <input
            id="password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Create a password"
            autoComplete="new-password"
            minLength={8}
            required
          />

          <label htmlFor="confirmPassword">Confirm Password *</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            value={form.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter password"
            autoComplete="new-password"
            minLength={8}
            required
          />

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="register-success" role="status">
              {success}
            </p>
          )}

          {wakingServer && (
            <p className="register-success" role="status" style={{ background: "#eff6ff", color: "#1d4ed8", borderColor: "#bfdbfe" }}>
              Connecting to server... Render free-tier cold starts can take 30–90 seconds.
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p className="register-link">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}

export default Register;
