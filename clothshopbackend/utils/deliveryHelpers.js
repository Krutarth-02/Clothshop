const crypto = require("crypto");
const mongoose = require("mongoose");

const generateDeliveryOTP = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

const hashDeliveryOTP = (otp) => {
  return crypto.createHash("sha256").update(otp).digest("hex");
};

const verifyDeliveryOTP = (otp, hashedOTP) => {
  if (
    typeof otp !== "string" ||
    !/^\d{6}$/.test(otp) ||
    typeof hashedOTP !== "string"
  ) {
    return false;
  }

  const incomingHash = Buffer.from(hashDeliveryOTP(otp), "hex");

  const storedHash = Buffer.from(hashedOTP, "hex");

  return (
    incomingHash.length === storedHash.length &&
    crypto.timingSafeEqual(incomingHash, storedHash)
  );
};

const generateDeliveryNumber = () => {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");

  const random = crypto.randomBytes(4).toString("hex").toUpperCase();

  return `DEL-${date}-${random}`;
};

const isValidObjectId = (id) => {
  return mongoose.isValidObjectId(id);
};

const addStatusHistory = (delivery, status, updatedBy, note = "") => {
  delivery.status = status;

  delivery.statusHistory.push({
    status,
    updatedBy,
    note,
    updatedAt: new Date(),
  });
};

module.exports = {
  generateDeliveryOTP,
  hashDeliveryOTP,
  verifyDeliveryOTP,
  generateDeliveryNumber,
  isValidObjectId,
  addStatusHistory,
};
