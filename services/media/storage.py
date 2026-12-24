"""Pluggable media storage abstraction supporting Local Filesystem and S3/Cloudflare R2/MinIO."""
import hashlib
import os
import re
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import BinaryIO, Optional, Protocol, Tuple

import boto3
from botocore.config import Config as BotoConfig

ALLOWED_MEDIA_MIMES = {
    "video/mp4": (".mp4", b"ftyp"),
    "video/webm": (".webm", b"\x1a\x45\xdf\xa3"),
    "image/png": (".png", b"\x89PNG\r\n\x1a\n"),
    "image/jpeg": (".jpg", b"\xff\xd8\xff"),
    "image/webp": (".webp", b"RIFF"),
    "audio/wav": (".wav", b"RIFF"),
    "audio/mpeg": (".mp3", None),
    "text/vtt": (".vtt", b"WEBVTT"),
}


class MediaValidationError(ValueError):
    pass


@dataclass
class StoredMediaObject:
    storage_provider: str
    storage_key: str
    size_bytes: int
    sha256_hash: str
    mime_type: str


def validate_upload_bytes(data: bytes, declared_mime: str, max_bytes: int) -> Tuple[str, str]:
    """Verify MIME allowlist, size limit, and magic-byte file signature."""
    if not data:
        raise MediaValidationError("Uploaded file is empty.")
    if len(data) > max_bytes:
        raise MediaValidationError(f"File exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB.")
    normalized_mime = declared_mime.split(";")[0].strip().lower()
    if normalized_mime not in ALLOWED_MEDIA_MIMES:
        raise MediaValidationError(f"Unsupported or unsafe media MIME type: {normalized_mime}")

    ext, signature = ALLOWED_MEDIA_MIMES[normalized_mime]
    header = data[:32]
    if normalized_mime == "video/mp4":
        if b"ftyp" not in header:
            raise MediaValidationError("Invalid MP4 container header signature.")
    elif normalized_mime == "audio/mpeg":
        if not (header.startswith(b"ID3") or (len(header) >= 2 and header[0] == 0xFF and (header[1] & 0xE0) == 0xE0)):
            raise MediaValidationError("Invalid MP3 audio signature.")
    elif signature is not None and not header.startswith(signature):
        raise MediaValidationError(f"File content magic bytes do not match declared MIME type {normalized_mime}.")

    # Reject disguised HTML/SVG/Script payloads
    lower_head = data[:256].lower()
    if b"<script" in lower_head or b"<!doctype html" in lower_head:
        raise MediaValidationError("Executable or HTML content disguised as media is forbidden.")

    return normalized_mime, ext


class StorageBackend(Protocol):
    provider_name: str

    def put_bytes(self, category: str, data: bytes, mime_type: str, ext: str) -> StoredMediaObject: ...

    def read_range(self, storage_key: str, start: int = 0, end: Optional[int] = None) -> Tuple[bytes, int]: ...

    def delete(self, storage_key: str) -> None: ...


class LocalFilesystemStorage:
    provider_name = "local"

    def __init__(self, base_dir: Path) -> None:
        self.base_dir = base_dir.resolve()
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def _safe_resolve(self, storage_key: str) -> Path:
        if ".." in storage_key or storage_key.startswith("/") or storage_key.startswith("\\"):
            raise MediaValidationError("Invalid storage key.")
        if not re.match(r"^[a-zA-Z0-9_./-]+$", storage_key):
            raise MediaValidationError("Malformed storage key.")
        target = (self.base_dir / storage_key).resolve()
        if not str(target).startswith(str(self.base_dir)):
            raise MediaValidationError("Path traversal blocked.")
        return target

    def put_bytes(self, category: str, data: bytes, mime_type: str, ext: str) -> StoredMediaObject:
        safe_cat = re.sub(r"[^a-z0-9_-]", "", category.lower()) or "general"
        digest = hashlib.sha256(data).hexdigest()
        key = f"{safe_cat}/{uuid.uuid4().hex}{ext}"
        dest = self._safe_resolve(key)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        return StoredMediaObject(
            storage_provider=self.provider_name,
            storage_key=key,
            size_bytes=len(data),
            sha256_hash=digest,
            mime_type=mime_type,
        )

    def read_range(self, storage_key: str, start: int = 0, end: Optional[int] = None) -> Tuple[bytes, int]:
        target = self._safe_resolve(storage_key)
        if not target.exists():
            raise FileNotFoundError(storage_key)
        total = target.stat().st_size
        actual_end = min(end if end is not None else total - 1, total - 1)
        if start < 0 or (total > 0 and start >= total):
            return b"", total
        length = max(0, actual_end - start + 1)
        with target.open("rb") as fh:
            fh.seek(start)
            chunk = fh.read(length)
        return chunk, total

    def delete(self, storage_key: str) -> None:
        target = self._safe_resolve(storage_key)
        if target.exists():
            os.remove(target)


class S3CompatibleStorage:
    """Works with Cloudflare R2, MinIO, and AWS S3."""

    provider_name = "s3"

    def __init__(
        self,
        endpoint_url: str,
        access_key_id: str,
        secret_access_key: str,
        bucket_name: str,
        region: str = "auto",
    ) -> None:
        self.bucket_name = bucket_name
        self.client = boto3.client(
            "s3",
            endpoint_url=endpoint_url or None,
            aws_access_key_id=access_key_id,
            aws_secret_access_key=secret_access_key,
            region_name=region,
            config=BotoConfig(signature_version="s3v4"),
        )

    def put_bytes(self, category: str, data: bytes, mime_type: str, ext: str) -> StoredMediaObject:
        safe_cat = re.sub(r"[^a-z0-9_-]", "", category.lower()) or "general"
        digest = hashlib.sha256(data).hexdigest()
        key = f"{safe_cat}/{uuid.uuid4().hex}{ext}"
        self.client.put_object(
            Bucket=self.bucket_name,
            Key=key,
            Body=data,
            ContentType=mime_type,
        )
        return StoredMediaObject(
            storage_provider=self.provider_name,
            storage_key=key,
            size_bytes=len(data),
            sha256_hash=digest,
            mime_type=mime_type,
        )

    def read_range(self, storage_key: str, start: int = 0, end: Optional[int] = None) -> Tuple[bytes, int]:
        head = self.client.head_object(Bucket=self.bucket_name, Key=storage_key)
        total = int(head["ContentLength"])
        actual_end = min(end if end is not None else total - 1, total - 1)
        resp = self.client.get_object(
            Bucket=self.bucket_name,
            Key=storage_key,
            Range=f"bytes={start}-{actual_end}",
        )
        return resp["Body"].read(), total

    def delete(self, storage_key: str) -> None:
        self.client.delete_object(Bucket=self.bucket_name, Key=storage_key)
