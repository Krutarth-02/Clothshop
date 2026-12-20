const crypto = require("crypto");

const getEncryptionKey = () => {
  const key = process.env.DELIVERY_ENCRYPTION_KEY;

  if (!key) {
    throw new Error("Delivery encryption key missing");
  }

  const buffer = Buffer.from(key, "base64");

  if (buffer.length !== 32) {
    throw new Error(
      "DELIVERY_ENCRYPTION_KEY must be a base64-encoded 32-byte key",
    );
  }

  return buffer;
};

const encryptCredentials = (data) => {
  const key = getEncryptionKey();

  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(data), "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(".");
};

const decryptCredentials = (encryptedData) => {
  const [iv, authTag, encrypted] = encryptedData.split(".");

  if (!iv || !authTag || !encrypted) {
    throw new Error("Invalid encrypted credentials");
  }

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(iv, "base64"),
  );

  decipher.setAuthTag(Buffer.from(authTag, "base64"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encrypted, "base64")),
    decipher.final(),
  ]);

  return JSON.parse(decrypted.toString("utf8"));
};

module.exports = {
  encryptCredentials,
  decryptCredentials,
};
