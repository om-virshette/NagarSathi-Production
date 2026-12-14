
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  MapPin,
  LoaderCircle,
} from "lucide-react";

import { loginUser, getCurrentUser } from "../api/auth";
import "../styles/login.css";

const DASHBOARD_ROUTES = {
  CITIZEN: "/citizen/dashboard",
  WORKER: "/worker/dashboard",
  STAFF: "/staff/dashboard",
  ADMIN: "/admin/dashboard",
};

export default function Login() {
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
      // Authenticate with Django and save JWT tokens.
      await loginUser(username.trim(), password);

      // Retrieve the authenticated user's profile and role.
      const currentUser = await getCurrentUser();
      console.log("Logged-in user:", currentUser);
      console.log("Dashboard route:", DASHBOARD_ROUTES[currentUser?.role]);

      if (!currentUser?.role) {
        throw new Error(
          "Your account role could not be identified. Please contact the administrator."
        );
      }

      // Save the profile for dashboard navigation and display.
      localStorage.setItem("user", JSON.stringify(currentUser));

      const dashboardPath = DASHBOARD_ROUTES[currentUser.role];

      if (!dashboardPath) {
        throw new Error(
          `Unsupported account role: ${currentUser.role}`
        );
      }

      navigate(dashboardPath, { replace: true });
    } catch (err) {
      console.error("Login failed:", err);

      const status = err.response?.status;

      if (status === 400 || status === 401) {
        setError("Invalid username or password. Please try again.");
      } else if (status === 403) {
        setError(
          "Your account does not have permission to log in."
        );
      } else if (err.code === "ECONNABORTED") {
        setError(
          "The server took too long to respond (Render free tier cold start). Please wait a moment and try again."
        );
      } else if (!err.response) {
        setError(
          "Unable to reach the server right now. If the backend was asleep, please wait a few seconds and try again."
        );
      } else {
        setError(
          err.response?.data?.detail ||
            err.response?.data?.message ||
            "Unable to log in. Please check your connection and try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-background-decoration login-decoration-one" />
      <div className="login-background-decoration login-decoration-two" />

      <div className="login-container">
        {/* Left information panel */}
        <section className="login-info-panel">
          <Link to="/" className="login-brand">
            <span className="login-brand-icon">
              <MapPin size={25} />
            </span>

            <span className="login-brand-text">
              <strong>NagarSathi</strong>
              <small>AI-Powered Civic Portal</small>
            </span>
          </Link>

          <div className="login-info-content">
            <span className="login-eyebrow">
              YOUR CITY, YOUR VOICE
            </span>

            <h1>
              Together, let's build a
              <span> better community.</span>
            </h1>

            <p>
              Report civic problems, track complaint progress, and
              help make your neighborhood cleaner, safer, and better.
            </p>

            <div className="login-feature-list">
              <div className="login-feature">
                <span className="login-feature-icon">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <strong>Secure Access</strong>
                  <small>Your account and information stay protected.</small>
                </div>
              </div>

              <div className="login-feature">
                <span className="login-feature-icon">
                  <MapPin size={20} />
                </span>
                <div>
                  <strong>Location-Based Reporting</strong>
                  <small>Help authorities identify civic issues.</small>
                </div>
              </div>

              <div className="login-feature">
                <span className="login-feature-icon">
                  <ArrowRight size={20} />
                </span>
                <div>
                  <strong>Track Progress</strong>
                  <small>Follow your complaints from submission to resolution.</small>
                </div>
              </div>
            </div>
          </div>

          <div className="login-info-footer">
            © {new Date().getFullYear()} NagarSathi. All rights reserved.
          </div>
        </section>

        {/* Login form */}
        <section className="login-form-panel">
          <div className="login-form-header">
            <div className="login-form-icon">
              <LockKeyhole size={25} />
            </div>

            <h2>Welcome Back!</h2>

            <p>Sign in to continue to your NagarSathi account.</p>
          </div>

          {error && (
            <div className="login-error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {wakingServer && (
            <div className="login-error" role="status" style={{ background: "#eff6ff", color: "#1d4ed8", borderColor: "#bfdbfe" }}>
              <LoaderCircle size={18} className="spin" />
              <span>Connecting to server... Render free-tier cold starts can take 30–90 seconds.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="login-field">
              <label htmlFor="login-username">
                Username
              </label>

              <div className="login-input-wrapper">
                <UserRound
                  size={19}
                  className="login-input-icon"
                />

                <input
                  id="login-username"
                  type="text"
                  name="username"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="login-password">
                Password
              </label>

              <div className="login-input-wrapper">
                <LockKeyhole
                  size={19}
                  className="login-input-icon"
                />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="login-submit-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={19}
                    className="login-spinner"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          <div className="login-form-footer">
            <p>
              Don't have a citizen account?{" "}
              <Link to="/register">Create an account</Link>
            </p>

            <Link to="/" className="login-back-home">
              <ArrowRight size={15} className="login-back-arrow" />
              Back to Home
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
