const OpenAI = require("openai");

let client = null;

// Created lazily so the server can still boot without an API key.
const getOpenAI = () => {
  if (!process.env.OPENAI_API_KEY) {
    const error = new Error("OPENAI_API_KEY is not configured.");
    error.status = 503;
    throw error;
  }
  client ||= new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
};

module.exports = getOpenAI;
