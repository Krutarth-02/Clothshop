module.exports = () => new URL(process.env.FRONTEND_URL || "http://localhost:5173").origin;
