
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  MapPin,
  BrainCircuit,
  BellRing,
  CheckCircle2,
  Camera,
  FileText,
  Eye,
  HeartHandshake,
  Building2,
  Menu,
  X,
  Sparkles,
  Users,
  Clock3,
} from "lucide-react";
import { useState } from "react";
import "../styles/dashboard.css";

export default function Dashboard() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const isLoggedIn = Boolean(
    localStorage.getItem("access_token")
  );

  const features = [
    {
      icon: Camera,
      title: "Easy Complaint Reporting",
      description:
        "Report potholes, garbage, water problems and other civic issues with photos and clear descriptions.",
      color: "cyan",
    },
    {
      icon: BrainCircuit,
      title: "AI-Powered Assistance",
      description:
        "AI helps analyze uploaded images and suggest the appropriate complaint category.",
      color: "violet",
    },
    {
      icon: MapPin,
      title: "GPS-Based Location",
      description:
        "Attach the location of a civic problem to help the responsible department identify the issue.",
      color: "blue",
    },
    {
      icon: BellRing,
      title: "Complaint Tracking",
      description:
        "Follow complaint status updates and stay informed as your reported issue progresses.",
      color: "orange",
    },
    {
      icon: ShieldCheck,
      title: "Transparent Process",
      description:
        "Keep complaint information organized and make progress easier for citizens to follow.",
      color: "green",
    },
    {
      icon: HeartHandshake,
      title: "Better Communities",
      description:
        "Help citizens and civic departments work together towards cleaner, safer neighbourhoods.",
      color: "pink",
    },
  ];

  const steps = [
    {
      number: "01",
      icon: Camera,
      title: "Report an Issue",
      description:
        "Capture or upload a photo and describe the civic problem.",
    },
    {
      number: "02",
      icon: BrainCircuit,
      title: "Analyze & Submit",
      description:
        "Review the suggested category and location, then submit your complaint.",
    },
    {
      number: "03",
      icon: FileText,
      title: "Track Progress",
      description:
        "Check your complaint status and follow its progress.",
    },
    {
      number: "04",
      icon: CheckCircle2,
      title: "Work Towards Resolution",
      description:
        "Follow updates until the complaint is marked resolved.",
    },
  ];

  const closeMenu = () => setMenuOpen(false);

  const startReporting = () => {
    navigate(
      isLoggedIn ? "/complaints/new" : "/login"
    );
  };

  return (
    <div className="ns-site">
      <header className="ns-navbar">
        <button
          type="button"
          className="ns-logo"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="NagarSathi home"
        >
          <span className="ns-logo-symbol">
            <Building2 size={24} />
          </span>
          <span className="ns-logo-text">
            Nagar<span>Sathi</span>
            <small>CIVIC CONNECT</small>
          </span>
        </button>

        <button
          type="button"
          className="ns-mobile-menu"
          onClick={() => setMenuOpen((value) => !value)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={`ns-nav-links ${menuOpen ? "ns-nav-open" : ""}`}>
          <a href="#home" onClick={closeMenu}>Home</a>
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#features" onClick={closeMenu}>Features</a>
          <a href="#how-it-works" onClick={closeMenu}>How It Works</a>

<button
  type="button"
  className="ns-nav-login"
  onClick={() => {
    closeMenu();

    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const role = String(user.role || "").trim().toUpperCase();

      const dashboardRoutes = {
        CITIZEN: "/citizen/dashboard",
        WORKER: "/worker/dashboard",
        STAFF: "/staff/dashboard",
        ADMIN: "/admin/dashboard",
      };

      const destination = dashboardRoutes[role];

      if (destination) {
        navigate(destination);
      } else {
        navigate("/login");
      }
    } catch (error) {
      console.error("Unable to determine user dashboard:", error);
      navigate("/login");
    }
  }}
>
  {isLoggedIn ? "My Dashboard" : "Sign In"}
  <ArrowRight size={16} />
</button>

        </nav>
      </header>

      <main>
        <section className="ns-hero" id="home">
          <div className="ns-hero-orb ns-orb-one" />
          <div className="ns-hero-orb ns-orb-two" />

          <div className="ns-hero-inner">
            <div className="ns-hero-copy">
              <div className="ns-announcement">
                <Sparkles size={15} />
                <span>SMARTER CITIES. STRONGER COMMUNITIES.</span>
              </div>

              <h1>
                Your City.
                <br />
                Your Voice.
                <br />
                <span>A Better Tomorrow.</span>
              </h1>

              <p className="ns-hero-description">
                Meet NagarSathi — an AI-powered civic complaint
                platform that connects citizens with civic
                departments to report problems, track progress,
                and help build better neighbourhoods.
              </p>

              <div className="ns-hero-actions">
                <button
                  type="button"
                  className="ns-btn-primary"
                  onClick={startReporting}
                >
                  Report a Problem
                  <ArrowRight size={19} />
                </button>

                <a className="ns-btn-secondary" href="#about">
                  Discover NagarSathi
                  <Eye size={18} />
                </a>
              </div>

              <div className="ns-hero-points">
                <span><CheckCircle2 size={16} /> Easy to use</span>
                <span><CheckCircle2 size={16} /> AI-assisted</span>
                <span><CheckCircle2 size={16} /> Location-aware</span>
              </div>
            </div>

            <div className="ns-hero-visual">
              <div className="ns-visual-glow" />

              <div className="ns-city-card">
                <div className="ns-city-top">
                  <div>
                    <span className="ns-mini-label">WELCOME TO</span>
                    <h3>NagarSathi</h3>
                    <p>Your civic companion</p>
                  </div>
                  <div className="ns-city-icon">
                    <Building2 size={29} />
                  </div>
                </div>

                <div className="ns-city-illustration">
                  <svg
                    viewBox="0 0 440 250"
                    role="img"
                    aria-label="Illustration of a clean, green city"
                  >
                    <defs>
                      <linearGradient id="nsSky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#c6f2ff" />
                        <stop offset="100%" stopColor="#f2fbff" />
                      </linearGradient>
                      <linearGradient id="nsBuilding" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#63b8ed" />
                        <stop offset="100%" stopColor="#2873b9" />
                      </linearGradient>
                    </defs>
                    <rect width="440" height="250" rx="18" fill="url(#nsSky)" />
                    <circle cx="345" cy="43" r="24" fill="#ffda83" />
                    <g fill="#fff" opacity=".8">
                      <ellipse cx="80" cy="43" rx="34" ry="12" />
                      <ellipse cx="100" cy="35" rx="20" ry="15" />
                      <ellipse cx="125" cy="44" rx="25" ry="10" />
                    </g>
                    <path d="M0 180 Q100 142 205 181 T440 166 V250 H0Z" fill="#a7e8c0" />
                    <g>
                      <rect x="25" y="105" width="65" height="101" rx="4" fill="#73b9e7" />
                      <rect x="37" y="119" width="13" height="16" rx="2" fill="#eafaff" />
                      <rect x="61" y="119" width="13" height="16" rx="2" fill="#eafaff" />
                      <rect x="37" y="147" width="13" height="16" rx="2" fill="#eafaff" />
                      <rect x="61" y="147" width="13" height="16" rx="2" fill="#eafaff" />
                      <rect x="104" y="78" width="80" height="130" rx="4" fill="url(#nsBuilding)" />
                      <rect x="118" y="94" width="15" height="17" rx="2" fill="#dff8ff" />
                      <rect x="153" y="94" width="15" height="17" rx="2" fill="#dff8ff" />
                      <rect x="118" y="124" width="15" height="17" rx="2" fill="#dff8ff" />
                      <rect x="153" y="124" width="15" height="17" rx="2" fill="#dff8ff" />
                      <rect x="118" y="154" width="15" height="17" rx="2" fill="#dff8ff" />
                      <rect x="153" y="154" width="15" height="17" rx="2" fill="#dff8ff" />
                      <rect x="203" y="121" width="60" height="86" rx="4" fill="#f7ffff" stroke="#85c5df" strokeWidth="2" />
                      <rect x="214" y="135" width="13" height="15" rx="2" fill="#86c8eb" />
                      <rect x="238" y="135" width="13" height="15" rx="2" fill="#86c8eb" />
                      <rect x="214" y="160" width="13" height="15" rx="2" fill="#86c8eb" />
                      <rect x="238" y="160" width="13" height="15" rx="2" fill="#86c8eb" />
                      <rect x="280" y="96" width="66" height="111" rx="4" fill="#4a9bd1" />
                      <rect x="291" y="110" width="13" height="16" rx="2" fill="#e4f9ff" />
                      <rect x="320" y="110" width="13" height="16" rx="2" fill="#e4f9ff" />
                      <rect x="291" y="139" width="13" height="16" rx="2" fill="#e4f9ff" />
                      <rect x="320" y="139" width="13" height="16" rx="2" fill="#e4f9ff" />
                      <rect x="360" y="127" width="54" height="80" rx="4" fill="#82c5e8" />
                    </g>
                    <path d="M0 207 H440 V250 H0Z" fill="#b7e8cc" />
                    <path d="M0 229 Q110 212 220 229 T440 222 V250 H0Z" fill="#83d1a8" />
                    <g fill="#288c66">
                      <rect x="15" y="185" width="7" height="28" rx="2" />
                      <circle cx="19" cy="179" r="15" />
                      <rect x="391" y="180" width="7" height="32" rx="2" />
                      <circle cx="395" cy="174" r="17" />
                    </g>
                    <path d="M184 250 L214 210 H250 L279 250Z" fill="#e7f1f5" />
                    <path d="M225 250 L231 213 H235 L241 250Z" fill="#9dbbc8" />
                  </svg>
                </div>

                <div className="ns-city-bottom">
                  <div className="ns-city-bottom-icon">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <strong>Every voice matters.</strong>
                    <span>Every civic issue deserves attention.</span>
                  </div>
                  <Sparkles size={19} className="ns-city-sparkle" />
                </div>
              </div>

              <div className="ns-float-card ns-float-top">
                <div className="ns-float-icon ns-float-cyan">
                  <MapPin size={21} />
                </div>
                <div>
                  <strong>Location aware</strong>
                  <span>Report where it matters</span>
                </div>
              </div>

              <div className="ns-float-card ns-float-bottom">
                <div className="ns-float-icon ns-float-purple">
                  <BrainCircuit size={21} />
                </div>
                <div>
                  <strong>Smart assistance</strong>
                  <span>AI-assisted reporting</span>
                </div>
              </div>
            </div>
          </div>

          <a className="ns-scroll-cue" href="#about">
            <span />
            Explore the platform
          </a>
        </section>

        <section className="ns-about section-reveal" id="about">
          <div className="ns-section-heading">
            <span className="ns-section-tag">ABOUT NAGARSATHI</span>
            <h2>
              Technology that brings
              <br />
              <span>citizens and cities closer.</span>
            </h2>
            <p>
              NagarSathi is designed to make civic problem
              reporting more accessible, organized, and
              transparent through technology.
            </p>
          </div>

          <div className="ns-about-grid">
            <article className="ns-about-card ns-about-main">
              <div className="ns-about-symbol">
                <HeartHandshake size={30} />
              </div>
              <h3>A smarter way to improve our neighbourhoods</h3>
              <p>
                From damaged roads and overflowing garbage
                to streetlight and drainage issues, NagarSathi
                helps citizens share problems with relevant
                information so civic teams can review and
                address them.
              </p>
              <a href="#how-it-works">
                See how it works <ArrowRight size={17} />
              </a>
            </article>

            <article className="ns-value-card">
              <div className="ns-value-icon"><Users size={24} /></div>
              <h3>Citizen First</h3>
              <p>
                A simple, accessible way for citizens to
                communicate civic concerns.
              </p>
            </article>

            <article className="ns-value-card">
              <div className="ns-value-icon"><Clock3 size={24} /></div>
              <h3>Better Visibility</h3>
              <p>
                Follow complaint status and see progress
                without losing track of reported issues.
              </p>
            </article>
          </div>
        </section>

        <section className="ns-features section-reveal" id="features">
          <div className="ns-section-heading">
            <span className="ns-section-tag">POWERFUL FEATURES</span>
            <h2>
              Everything you need for
              <br />
              <span>smarter civic participation.</span>
            </h2>
            <p>
              Useful technology, meaningful information, and
              a more connected civic experience.
            </p>
          </div>

          <div className="ns-feature-grid">
            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <article
                  className={`ns-feature-card ns-feature-${feature.color}`}
                  key={feature.title}
                  style={{ "--card-index": index }}
                >
                  <div className="ns-feature-icon">
                    <Icon size={25} />
                  </div>
                  <span className="ns-feature-number">
                    0{index + 1}
                  </span>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                  <div className="ns-feature-line" />
                </article>
              );
            })}
          </div>
        </section>

        <section className="ns-process section-reveal" id="how-it-works">
          <div className="ns-process-heading">
            <span className="ns-section-tag">SIMPLE PROCESS</span>
            <h2>
              From problem
              <br />
              <span>to progress.</span>
            </h2>
            <p>
              Reporting a civic problem should be easy.
              NagarSathi guides you through each step.
            </p>

            <button
              type="button"
              className="ns-btn-primary"
              onClick={startReporting}
            >
              Get Started <ArrowRight size={18} />
            </button>
          </div>

          <div className="ns-steps">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <article className="ns-step" key={step.number}>
                  <div className="ns-step-marker">
                    <span>{step.number}</span>
                    <div className="ns-step-icon">
                      <Icon size={23} />
                    </div>
                  </div>
                  <div className="ns-step-content">
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="ns-cta-section">
          <div className="ns-cta-orb" />
          <div className="ns-cta-content">
            <span className="ns-cta-tag">
              <Sparkles size={15} /> YOUR CITY NEEDS YOUR VOICE
            </span>
            <h2>
              Small actions.
              <br />
              <span>Meaningful change.</span>
            </h2>
            <p>
              See a civic problem? Be part of the solution.
              Start with NagarSathi and help build a better
              community.
            </p>
            <button
              type="button"
              className="ns-btn-white"
              onClick={startReporting}
            >
              Report a Problem <ArrowRight size={19} />
            </button>
          </div>
        </section>
      </main>

      <footer className="ns-site-footer">
        <div className="ns-footer-brand">
          <span className="ns-logo-symbol">
            <Building2 size={22} />
          </span>
          <div>
            <strong>NagarSathi</strong>
            <span>Your civic companion</span>
          </div>
        </div>

        <p>
          Connecting citizens. Empowering communities.
          Building better cities.
        </p>

        <div className="ns-footer-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#features">Features</a>
          <button
            type="button"
            onClick={() => navigate("/login")}
          >
            Sign In
          </button>
        </div>

        <div className="ns-footer-bottom">
          © {new Date().getFullYear()} NagarSathi Civic Portal.
          Built for better communities.
        </div>
      </footer>
    </div>
  );
}
