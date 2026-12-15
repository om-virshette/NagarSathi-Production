"""
Django settings for nagarsathi project.

Supports both local development (MySQL/SQLite + local media) and Render
production deployment (PostgreSQL via DATABASE_URL, WhiteNoise static files,
Cloudinary persistent media storage, and HTTPS security settings).
"""

import os
from datetime import timedelta
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# Load .env when present (local development); Render injects env vars directly.
load_dotenv(BASE_DIR / ".env", override=False)


def _parse_csv_env(names, default=None, strip_trailing_slash=False):
    for name in names:
        raw = os.getenv(name, "").strip()
        if raw:
            items = []
            for item in raw.split(","):
                val = item.strip()
                if strip_trailing_slash:
                    val = val.rstrip("/")
                if val:
                    items.append(val)
            if items:
                return items
    return list(default) if default else []


# SECURITY WARNING: don't run with debug turned on in production!
_raw_debug = os.getenv("DEBUG", os.getenv("DJANGO_DEBUG", "False"))
DEBUG = _raw_debug.strip().lower() in ("1", "true", "yes", "on")

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.getenv("SECRET_KEY", os.getenv("DJANGO_SECRET_KEY", "")).strip()
if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = "dev-only-insecure-nagarsathi-key-change-in-production"
    else:
        raise ImproperlyConfigured(
            "SECRET_KEY (or DJANGO_SECRET_KEY) must be set when DEBUG is False."
        )

ALLOWED_HOSTS = _parse_csv_env(
    ["ALLOWED_HOSTS", "DJANGO_ALLOWED_HOSTS"],
    default=["127.0.0.1", "localhost"] if DEBUG else [],
)

RENDER_EXTERNAL_HOSTNAME = os.getenv("RENDER_EXTERNAL_HOSTNAME", "").strip()
if RENDER_EXTERNAL_HOSTNAME and RENDER_EXTERNAL_HOSTNAME not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)


# Cloudinary persistent media detection
CLOUDINARY_URL = os.getenv("CLOUDINARY_URL", "").strip()
CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY", "").strip()
CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET", "").strip()

USE_CLOUDINARY = bool(
    CLOUDINARY_URL
    or (CLOUDINARY_CLOUD_NAME and CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET)
)


# Application definition
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    "rest_framework",
    "rest_framework_simplejwt",
    "corsheaders",

    "accounts",
    "departments",
    "complaints",
    "notifications",
]

if USE_CLOUDINARY:
    INSTALLED_APPS += [
        "cloudinary_storage",
        "cloudinary",
    ]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "nagarsathi.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "nagarsathi.wsgi.application"


# Database
# Priority:
# 1. DATABASE_URL (Render Managed PostgreSQL)
# 2. Local MySQL env vars (DB_NAME / DB_USER / DB_PASSWORD)
# 3. Local SQLite fallback when DEBUG=True
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
DB_NAME = os.getenv("DB_NAME", "").strip()

if DATABASE_URL:
    _db_ssl_env = os.getenv("DB_SSL_REQUIRE", "").strip().lower()
    if _db_ssl_env in ("1", "true", "yes"):
        db_ssl_require = True
    elif _db_ssl_env in ("0", "false", "no"):
        db_ssl_require = False
    else:
        db_ssl_require = ".render.com" in DATABASE_URL and "sslmode=" not in DATABASE_URL

    db_config = dj_database_url.parse(
        DATABASE_URL,
        conn_max_age=300,
        conn_health_checks=True,
        ssl_require=db_ssl_require,
    )
    if db_config.get("ENGINE") == "django.db.backends.postgresql":
        options = dict(db_config.get("OPTIONS") or {})
        options.setdefault("connect_timeout", 10)
        db_config["OPTIONS"] = options
    DATABASES = {"default": db_config}
elif DB_NAME:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.mysql",
            "NAME": DB_NAME,
            "USER": os.getenv("DB_USER", ""),
            "PASSWORD": os.getenv("DB_PASSWORD", ""),
            "HOST": os.getenv("DB_HOST", "127.0.0.1"),
            "PORT": os.getenv("DB_PORT", "3306"),
            "OPTIONS": {
                "charset": "utf8mb4",
            },
        }
    }
else:
    if not DEBUG:
        raise ImproperlyConfigured(
            "DATABASE_URL must be configured when DEBUG is False."
        )
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }


# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]

AUTH_USER_MODEL = "accounts.User"


# REST Framework & JWT
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=60),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "AUTH_HEADER_TYPES": ("Bearer",),
}


# Internationalization
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True


# Static files & WhiteNoise
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"


# Media & Persistent Storage
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

if USE_CLOUDINARY and not CLOUDINARY_URL:
    CLOUDINARY_STORAGE = {
        "CLOUD_NAME": CLOUDINARY_CLOUD_NAME,
        "API_KEY": CLOUDINARY_API_KEY,
        "API_SECRET": CLOUDINARY_API_SECRET,
        "SECURE": True,
    }
elif USE_CLOUDINARY:
    CLOUDINARY_STORAGE = {
        "SECURE": True,
    }

STORAGES = {
    "default": {
        "BACKEND": (
            "cloudinary_storage.storage.MediaCloudinaryStorage"
            if USE_CLOUDINARY
            else "django.core.files.storage.FileSystemStorage"
        ),
    },
    "staticfiles": {
        "BACKEND": (
            "django.contrib.staticfiles.storage.StaticFilesStorage"
            if DEBUG
            else "whitenoise.storage.CompressedManifestStaticFilesStorage"
        ),
    },
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# CORS & CSRF
CORS_ALLOWED_ORIGINS = _parse_csv_env(
    ["CORS_ALLOWED_ORIGINS"],
    strip_trailing_slash=True,
    default=["http://localhost:5173", "http://127.0.0.1:5173"] if DEBUG else [],
)
CORS_ALLOW_CREDENTIALS = True

CSRF_TRUSTED_ORIGINS = _parse_csv_env(
    ["CSRF_TRUSTED_ORIGINS"],
    strip_trailing_slash=True,
    default=["http://localhost:5173", "http://127.0.0.1:5173"] if DEBUG else [],
)
if RENDER_EXTERNAL_HOSTNAME:
    _render_origin = f"https://{RENDER_EXTERNAL_HOSTNAME}"
    if _render_origin not in CSRF_TRUSTED_ORIGINS:
        CSRF_TRUSTED_ORIGINS.append(_render_origin)


# AI & Upload Settings
AI_MODEL_PATH = os.getenv("AI_MODEL_PATH", str(BASE_DIR / "ai_models" / "best.pt")).strip()
AI_CONFIDENCE_THRESHOLD = float(os.getenv("AI_CONFIDENCE_THRESHOLD", "0.25"))
MAX_UPLOAD_IMAGE_SIZE_MB = int(os.getenv("MAX_UPLOAD_IMAGE_SIZE_MB", "5"))


# Production HTTPS & Security Settings
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = os.getenv("SECURE_SSL_REDIRECT", "True").strip().lower() in (
        "1",
        "true",
        "yes",
    )
    SECURE_REDIRECT_EXEMPT = [r"^api/health/?$", r"^health/?$", r"^api/ready/?$", r"^api/health/db/?$"]
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = int(os.getenv("SECURE_HSTS_SECONDS", "31536000"))
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    X_FRAME_OPTIONS = "DENY"


# Logging (stdout for Render logs)
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "standard": {
            "format": "[{levelname}] {asctime} {name}: {message}",
            "style": "{",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "standard",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": os.getenv("LOG_LEVEL", "INFO"),
    },
    "loggers": {
        "django": {
            "handlers": ["console"],
            "level": os.getenv("DJANGO_LOG_LEVEL", "INFO"),
            "propagate": False,
        },
    },
}
