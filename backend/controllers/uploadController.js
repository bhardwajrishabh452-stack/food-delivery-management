import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRIVATE_UPLOAD_DIR = path.join(backendDirectory, "uploads", "private");

const MIME_MAP = {
  "image/jpeg": { ext: "jpg", check: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff },
  "image/png": {
    ext: "png",
    check: (buf) => buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  },
  "image/webp": {
    ext: "webp",
    check: (buf) =>
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
  },
  "application/pdf": {
    ext: "pdf",
    check: (buf) => buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-"
  }
};

const EXT_TO_MIME = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf"
};

const DOCUMENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf)$/i;

export const isValidDocumentId = (value) =>
  typeof value === "string" && DOCUMENT_ID_PATTERN.test(value);

export const uploadVerificationDocument = async (req, res) => {
  try {
    const contentType = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
    const spec = MIME_MAP[contentType];
    if (!spec) {
      return res.status(400).json({
        success: false,
        message: "Only JPEG, PNG, WEBP images or PDF documents are supported"
      });
    }

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ success: false, message: "Uploaded file cannot be empty" });
    }
    if (req.body.length > 2 * 1024 * 1024) {
      return res.status(413).json({ success: false, message: "Document exceeds the 2MB limit" });
    }
    if (!spec.check(req.body)) {
      return res.status(400).json({
        success: false,
        message: "File contents do not match the declared document format"
      });
    }

    const rawFileName = String(req.headers["x-file-name"] || `document.${spec.ext}`);
    const safeFileName = path.basename(rawFileName).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || `document.${spec.ext}`;
    const documentId = `${randomUUID()}.${spec.ext}`;

    await fs.mkdir(PRIVATE_UPLOAD_DIR, { recursive: true });
    const destination = path.resolve(PRIVATE_UPLOAD_DIR, documentId);
    if (!destination.startsWith(`${PRIVATE_UPLOAD_DIR}${path.sep}`)) {
      return res.status(400).json({ success: false, message: "Invalid document storage target" });
    }

    await fs.writeFile(destination, req.body);

    return res.status(201).json({
      success: true,
      data: {
        documentId,
        fileName: safeFileName,
        mimeType: contentType,
        size: req.body.length,
        uploadedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("[Upload] Document upload failed", error);
    return res.status(500).json({ success: false, message: "Unable to upload verification document" });
  }
};

export const serveAdminDocument = async (req, res) => {
  try {
    const { documentId } = req.params;
    if (!isValidDocumentId(documentId)) {
      return res.status(400).json({ success: false, message: "Invalid document identifier" });
    }

    const filePath = path.resolve(PRIVATE_UPLOAD_DIR, documentId);
    if (!filePath.startsWith(`${PRIVATE_UPLOAD_DIR}${path.sep}`)) {
      return res.status(400).json({ success: false, message: "Invalid document path" });
    }

    const ext = path.extname(documentId).slice(1).toLowerCase();
    const mimeType = EXT_TO_MIME[ext] || "application/octet-stream";
    const contents = await fs.readFile(filePath);

    res.setHeader("Content-Type", mimeType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    return res.send(contents);
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({ success: false, message: "Document not found" });
    }
    console.error("[Upload] Document retrieval failed", error);
    return res.status(500).json({ success: false, message: "Unable to load document" });
  }
};
