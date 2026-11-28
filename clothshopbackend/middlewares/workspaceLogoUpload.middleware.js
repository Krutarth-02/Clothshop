const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const multer = require("multer");

const uploadDirectory = path.join(__dirname, "..", "public", "uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

module.exports = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => callback(null, `workspace-${randomUUID()}${extensions[file.mimetype] || ".img"}`),
  }),
  fileFilter: (_req, file, callback) => {
    if (!extensions[file.mimetype]) {
      const error = new Error("Upload a JPG, PNG, or WEBP image.");
      error.status = 400;
      return callback(error, false);
    }
    callback(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});
