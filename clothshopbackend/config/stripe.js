const Stripe = require("stripe");

let client = null;

// Created lazily so the server can still boot without Stripe keys.
const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    const error = new Error("Stripe is not configured. Set STRIPE_SECRET_KEY.");
    error.status = 503;
    throw error;
  }
  client ||= new Stripe(key);
  return client;
};

module.exports = getStripe;
