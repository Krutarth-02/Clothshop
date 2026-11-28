const multer = require("multer");

const extensions = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

module.exports = multer({
  storage: multer.diskStorage({
    destination: `${__dirname}/../public/uploads`,
    filename: (_req, file, callback) => callback(null, `profile-${Date.now()}-${Math.random().toString(36).slice(2)}${extensions[file.mimetype] || ".img"}`),
  }),
  fileFilter: (_req, file, callback) => {
    if (extensions[file.mimetype]) return callback(null, true);
    const error = new Error("Only JPG, PNG, and WEBP images are allowed.");
    error.status = 400;
    return callback(error, false);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});
