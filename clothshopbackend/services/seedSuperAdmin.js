const bcrypt = require("bcryptjs");
const User = require("../models/User");

const seedSuperAdmin = async () => {
  const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD;

  if (!email || !password || password.length < 16 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Set SUPERADMIN_EMAIL and a SUPERADMIN_PASSWORD of 16 to 72 bytes in the backend .env.");
  }

  const existing = await User.findOne({ email }).collation({ locale: "en", strength: 2 });
  if (existing) {
    if (existing.role !== "superadmin") {
      throw new Error("SUPERADMIN_EMAIL is already assigned to a non-superadmin account.");
    }
    return existing;
  }

  return User.create({
    fullName: "Super Admin",
    email,
    password: await bcrypt.hash(password, 12),
    role: "superadmin",
  });
};

module.exports = seedSuperAdmin;
