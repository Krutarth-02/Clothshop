const multer = require("multer");

const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);

// Up to 10 product photos at once (field "images", 5 MB each). Kept in memory, then sent on to Cloudinary or disk.
module.exports = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, callback) => {
    if (!allowed.has(file.mimetype)) {
      const error = new Error("Upload JPG, PNG or WEBP images only.");
      error.status = 400;
      return callback(error, false);
    }
    callback(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
});
