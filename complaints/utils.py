from decimal import Decimal
from io import BytesIO

from django.conf import settings
from django.core.exceptions import ValidationError
from PIL import ExifTags, Image, UnidentifiedImageError

ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}


def validate_uploaded_image(uploaded_file):
    """Validate uploaded image integrity, format, and maximum size limit."""
    if uploaded_file is None:
        return uploaded_file

    max_mb = getattr(settings, "MAX_UPLOAD_IMAGE_SIZE_MB", 5)
    max_bytes = max_mb * 1024 * 1024
    if uploaded_file.size > max_bytes:
        raise ValidationError(f"Image size must not exceed {max_mb} MB.")

    try:
        pos = uploaded_file.tell()
    except Exception:
        pos = 0

    try:
        raw_bytes = uploaded_file.read()
        with Image.open(BytesIO(raw_bytes)) as img:
            fmt = (img.format or "").upper()
            img.verify()
        if fmt not in ALLOWED_IMAGE_FORMATS:
            raise ValidationError(
                "Unsupported image format. Please upload JPEG, PNG, WEBP, or GIF."
            )
    except ValidationError:
        raise
    except (UnidentifiedImageError, OSError, ValueError):
        raise ValidationError("Invalid or corrupted image file.")
    finally:
        try:
            uploaded_file.seek(pos)
        except Exception:
            pass

    return uploaded_file


def _convert_dms_to_decimal(dms_values, ref):
    degrees = float(dms_values[0])
    minutes = float(dms_values[1])
    seconds = float(dms_values[2])
    decimal = degrees + (minutes / 60.0) + (seconds / 3600.0)
    if ref in ("S", "W"):
        decimal = -decimal
    return Decimal(str(round(decimal, 7)))


def extract_gps_from_image(uploaded_file):
    """Extract (latitude, longitude) from EXIF GPS metadata if present."""
    if uploaded_file is None:
        return None, None

    try:
        pos = uploaded_file.tell()
    except Exception:
        pos = 0

    try:
        raw_bytes = uploaded_file.read()
        with Image.open(BytesIO(raw_bytes)) as img:
            exif_data = img.getexif()
            if not exif_data:
                return None, None

            gps_ifd = None
            for tag_id, _ in exif_data.items():
                if ExifTags.TAGS.get(tag_id) == "GPSInfo":
                    gps_ifd = exif_data.get_ifd(tag_id)
                    break

            if not gps_ifd:
                return None, None

            gps_parsed = {
                ExifTags.GPSTAGS.get(k, k): v for k, v in gps_ifd.items()
            }

            lat_vals = gps_parsed.get("GPSLatitude")
            lat_ref = gps_parsed.get("GPSLatitudeRef")
            lon_vals = gps_parsed.get("GPSLongitude")
            lon_ref = gps_parsed.get("GPSLongitudeRef")

            if lat_vals and lat_ref and lon_vals and lon_ref:
                lat = _convert_dms_to_decimal(lat_vals, str(lat_ref).upper())
                lon = _convert_dms_to_decimal(lon_vals, str(lon_ref).upper())
                return lat, lon
    except Exception:
        return None, None
    finally:
        try:
            uploaded_file.seek(pos)
        except Exception:
            pass

    return None, None
