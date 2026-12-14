
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Camera,
  Upload,
  Send,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  FileText,
  Trash2,
  Lightbulb,
  Droplets,
  Construction,
  MapPinned,
  BrainCircuit,
} from "lucide-react";

import api from "../api/axios";
import "../styles/report-problem.css";

const CATEGORIES = [
  { value: "ROAD", label: "Road & Potholes", icon: Construction },
  { value: "GARBAGE", label: "Garbage & Waste", icon: Trash2 },
  { value: "STREETLIGHT", label: "Streetlights", icon: Lightbulb },
  { value: "WATER", label: "Water Supply", icon: Droplets },
  { value: "DRAINAGE", label: "Drainage", icon: MapPinned },
  { value: "OTHER", label: "Other Problem", icon: FileText },
];

export default function ReportProblem() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    area: "",
    latitude: "",
    longitude: "",
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    if (preview) URL.revokeObjectURL(preview);

    setImage(file);
    setPreview(URL.createObjectURL(file));
    setError("");
  };

  const getLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }

    setLoadingLocation(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((previous) => ({
          ...previous,
          latitude: position.coords.latitude.toFixed(7),
          longitude: position.coords.longitude.toFixed(7),
        }));
        setLoadingLocation(false);
      },
      (locationError) => {
        const message =
          locationError.code === 1
            ? "Location permission was denied. Allow location access in your browser."
            : locationError.code === 2
              ? "Your location is unavailable. Try again outdoors."
              : "Location request timed out. Please try again.";

        setError(message);
        setLoadingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    if (!form.title.trim() || !form.description.trim() || !form.category) {
      setError("Please fill in the title, description, and category.");
      return;
    }

    if (!image) {
      setError("Please upload a photo of the problem.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const data = new FormData();

      data.append("title", form.title.trim());
      data.append("description", form.description.trim());
      data.append("category", form.category);
      data.append("area", form.area.trim());
      data.append("image", image);

      if (form.latitude && form.longitude) {
        data.append("latitude", form.latitude);
        data.append("longitude", form.longitude);
      }

      // Django must derive the citizen from the authenticated JWT.
      // Do not send a citizen ID supplied by the browser.
      const response = await api.post("complaints/", data);

      setSuccess(
        `Complaint submitted successfully${response.data?.id ? `! Complaint ID: ${response.data.id}` : "!"}`
      );

      setForm({
        title: "",
        description: "",
        category: "",
        area: "",
        latitude: "",
        longitude: "",
      });

      setImage(null);
      if (preview) URL.revokeObjectURL(preview);
      setPreview("");

      const fileInput = document.getElementById("problem-image");
      if (fileInput) fileInput.value = "";

    } catch (err) {
      console.error(
        "Complaint submission error:",
        err.response?.data || err
      );

      const responseData = err.response?.data;

      if (err.response?.status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else if (err.response?.status === 400) {
        const details = responseData
          ? Object.entries(responseData)
              .map(([key, value]) =>
                `${key}: ${Array.isArray(value) ? value.join(", ") : typeof value === "string" ? value : JSON.stringify(value)}`
              )
              .join(" | ")
          : "Please check the information you entered.";

        setError(details);
      } else {
        setError(
          responseData?.detail ||
          responseData?.message ||
          "Unable to submit your complaint. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="report-page">
      <div className="report-container">
       <button
  type="button"
  className="report-back"
  onClick={() => navigate("/citizen/dashboard")}
>
  <ArrowLeft size={18} />
  Back to Dashboard
</button>

        <header className="report-header">
          <div className="report-header-icon">
            <FileText size={27} />
          </div>
          <p className="report-eyebrow">CITIZEN SERVICES</p>
          <h1>Report My Problem</h1>
          <p>
            Help improve your community. Tell us what is wrong, add a
            photo, and share the location so the concerned department
            can investigate.
          </p>
        </header>
<div className="ai-coming-soon">
  <div className="ai-coming-icon">
    <BrainCircuit size={25} />
  </div>

  <div>
    <span className="ai-coming-badge">
      AI UNDER DEVELOPMENT
    </span>

    <h3>AI Image Detection – Coming Soon!</h3>

    <p>
      Our AI model is currently being trained to identify
      potholes, garbage, damaged streetlights, water leakage
      and drainage problems from uploaded images.
    </p>

    <small>
      AI model training and integration are in progress.
    </small>
  </div>
</div>
        <form className="report-card" onSubmit={handleSubmit}>
          <div className="report-section-heading">
            <span className="report-step">01</span>
            <div>
              <h2>Problem Details</h2>
              <p>Describe the civic issue you have noticed.</p>
            </div>
          </div>

          <label htmlFor="problem-title">Complaint Title *</label>
          <input
            id="problem-title"
            name="title"
            type="text"
            placeholder="e.g. Large pothole near the main road"
            value={form.title}
            onChange={handleChange}
            maxLength={200}
            required
          />

          <label htmlFor="problem-category">Problem Category *</label>
          <div className="report-category-grid">
            {CATEGORIES.map(({ value, label, icon: Icon }) => (
              <button
                type="button"
                key={value}
                className={`report-category ${form.category === value ? "selected" : ""}`}
                onClick={() => {
                  setForm((previous) => ({ ...previous, category: value }));
                  setError("");
                }}
                aria-pressed={form.category === value}
              >
                <Icon size={22} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <input
            id="problem-category"
            type="text"
            value={form.category}
            required
            readOnly
            tabIndex={-1}
            aria-label="Selected problem category"
            className="report-category-validation"
          />

          <label htmlFor="problem-description">Problem Description *</label>
          <textarea
            id="problem-description"
            name="description"
            rows={5}
            placeholder="Explain the issue, how long it has existed, and how it affects residents..."
            value={form.description}
            onChange={handleChange}
            required
          />

          <div className="report-section-heading report-section-spaced">
            <span className="report-step">02</span>
            <div>
              <h2>Photo Evidence</h2>
              <p>Upload a clear photo of the problem (maximum 5 MB).</p>
            </div>
          </div>

          <label htmlFor="problem-image" className="report-upload">
            {preview ? (
              <img
                src={preview}
                alt="Preview of uploaded civic problem"
                className="report-image-preview"
              />
            ) : (
              <>
                <div className="report-upload-icon">
                  <Camera size={28} />
                </div>
                <strong>Upload a problem photo</strong>
                <span>Choose an image from your device</span>
                <span className="report-upload-button">
                  <Upload size={16} /> Choose Photo
                </span>
              </>
            )}
          </label>

          <input
            id="problem-image"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImageChange}
            className="report-file-input"
          />

          {preview && (
            <button
              type="button"
              className="report-remove-image"
              onClick={() => {
                URL.revokeObjectURL(preview);
                setPreview("");
                setImage(null);
                const input = document.getElementById("problem-image");
                if (input) input.value = "";
              }}
            >
              <Trash2 size={16} /> Remove photo
            </button>
          )}

          <div className="report-section-heading report-section-spaced">
            <span className="report-step">03</span>
            <div>
              <h2>Problem Location</h2>
              <p>Help the municipal team find the exact location.</p>
            </div>
          </div>

          <label htmlFor="problem-area">Area / Landmark</label>
          <input
            id="problem-area"
            name="area"
            type="text"
            placeholder="e.g. Rahatani, near the bus stop"
            value={form.area}
            onChange={handleChange}
            maxLength={200}
          />

          <button
            type="button"
            className="report-location-button"
            onClick={getLocation}
            disabled={loadingLocation}
          >
            {loadingLocation ? (
              <LoaderCircle size={18} />
            ) : (
              <MapPin size={18} />
            )}
            {loadingLocation ? "Getting Location..." : "Use My Current GPS Location"}
          </button>

          {form.latitude && form.longitude && (
            <div className="report-location-success">
              <CheckCircle2 size={18} />
              <span>
                GPS location captured: {form.latitude}, {form.longitude}
              </span>
            </div>
          )}

          <p className="report-location-note">
            GPS is optional. Your browser may ask for location permission.
          </p>

          {error && (
            <div className="report-alert report-alert-error" role="alert">
              <AlertCircle size={19} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="report-alert report-alert-success" role="status">
              <CheckCircle2 size={19} />
              <span>{success}</span>
            </div>
          )}

          <button
            type="submit"
            className="report-submit"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <LoaderCircle size={19} />
                Submitting Complaint...
              </>
            ) : (
              <>
                Submit Complaint
                <Send size={18} />
              </>
            )}
          </button>

          <p className="report-privacy-note">
            Your complaint will be associated with your authenticated
            account. Please avoid uploading photos containing sensitive
            personal information.
          </p>
        </form>
      </div>
    </main>
  );
}
