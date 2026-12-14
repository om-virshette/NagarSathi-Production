import "../styles/admin-login.css";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Eye, EyeOff, LockKeyhole, User, AlertCircle } from "lucide-react";

import { loginUser, getCurrentUser } from "../api/auth";


const DASHBOARD_ROUTES = {
  ADMIN: "/admin/dashboard",
  STAFF: "/staff/dashboard",
  WORKER: "/worker/dashboard",
  CITIZEN: "/citizen/dashboard",
};

export default function AdminLogin() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [wakingServer, setWakingServer] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading) {
      setWakingServer(false);
      return;
    }
    const timer = setTimeout(() => setWakingServer(true), 3500);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    setLoading(true);

    try {
      await loginUser(username.trim(), password);

      const user = await getCurrentUser();

      if (!user || !user.role) {
        throw new Error("Unable to retrieve your account role.");
      }

      if (user.role !== "ADMIN") {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("user");

        setError("Access denied. This login is for administrators only.");
        return;
      }

      localStorage.setItem("user", JSON.stringify(user));
      navigate(DASHBOARD_ROUTES.ADMIN, { replace: true });
    } catch (err) {
      const status = err?.response?.status;

      if (status === 401) {
        setError("Invalid username or password. Please try again.");
      } else if (status === 403) {
        setError("You do not have administrator access.");
      } else if (err?.code === "ECONNABORTED") {
        setError(
          "The server took too long to respond (Render free tier cold start). Please wait a moment and try again."
        );
      } else if (!err?.response) {
        setError(
          "Unable to reach the server right now. If the backend was asleep, please wait a few seconds and try again."
        );
      } else {
        setError(
          err?.response?.data?.detail ||
            err?.response?.data?.message ||
            err?.message ||
            "Unable to log in. Please check your connection and try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <Link to="/" className="admin-login-brand">
          <span className="admin-login-brand-icon">
            <ShieldCheck size={30} />
          </span>

          <span>
            <strong>NagarSathi</strong>
            <small>Administration Portal</small>
          </span>
        </Link>

        <div className="admin-login-heading">
          <span className="admin-login-badge">
            <LockKeyhole size={15} />
            SECURE ADMIN ACCESS
          </span>

          <h1>Administrator Login</h1>

          <p>
            Sign in with your administrator account to manage civic
            complaints and services.
          </p>
        </div>

        {error && (
          <div className="admin-login-error" role="alert">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {wakingServer && (
          <div className="admin-login-error" role="status" style={{ background: "#eff6ff", color: "#1d4ed8", borderColor: "#bfdbfe" }}>
            <ShieldCheck size={19} />
            <span>Connecting to server... Render free-tier cold starts can take 30–90 seconds.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="admin-login-form">
          <label htmlFor="admin-username">Username</label>

          <div className="admin-login-input-wrap">
            <User size={19} />

            <input
              id="admin-username"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter administrator username"
              autoComplete="username"
              required
            />
          </div>

          <label htmlFor="admin-password">Password</label>

          <div className="admin-login-input-wrap">
            <LockKeyhole size={19} />

            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="admin-password-toggle"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <button
            type="submit"
            className="admin-login-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign In to Admin Portal"}
          </button>
        </form>

        <div className="admin-login-footer">
          <ShieldCheck size={16} />
          Authorized administrators only
        </div>

        <Link to="/login" className="admin-login-back">
          Return to regular login
        </Link>
      </section>
    </main>
  );
}
