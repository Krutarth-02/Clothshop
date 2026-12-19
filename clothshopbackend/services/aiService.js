const getOpenAI = require("../config/openai");

const generateProductDescription = async (product) => {
  const response = await getOpenAI().responses.create({
    model: process.env.OPENAI_MODEL || "gpt-5",
    input: [
      {
        role: "system",
        content:
          "Write an accurate ecommerce product description. Never invent specifications, materials, or claims.",
      },
      {
        role: "user",
        content: JSON.stringify({
          name: product.name,
          category: product.category,
          existingDescription: product.description,
        }),
      },
    ],
  });

  return response.output_text;
};

const generateProductEmbedding = async (text) => {
  const response = await getOpenAI().embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  return response.data[0].embedding;
};

const analyzeReview = async (comment) => {
  const response = await getOpenAI().responses.create({
    model: process.env.OPENAI_MODEL || "gpt-5",
    input: [
      {
        role: "system",
        content:
          "Classify the review sentiment. Return JSON with sentiment (positive, neutral, negative) and summary.",
      },
      {
        role: "user",
        content: comment,
      },
    ],
    text: {
      format: {
        type: "json_object",
      },
    },
  });

  return JSON.parse(response.output_text);
};

module.exports = {
  generateProductDescription,
  generateProductEmbedding,
  analyzeReview,
};
