const getOpenAI = require("../../config/openai");

const MAX_TOOL_ROUNDS = 5;
const MAX_CARDS = 8;

// Pulls product-like objects (productId + name) out of any tool result.
const collectProducts = (value, found) => {
  if (Array.isArray(value)) return value.forEach((item) => collectProducts(item, found));
  if (!value || typeof value !== "object") return;
  if (value.productId && value.name && value.price != null) {
    found.set(String(value.productId), {
      productId: String(value.productId), name: value.name, price: value.price,
      stock: value.stock, category: value.category, image: value.image || "",
    });
  }
  Object.values(value).forEach((child) => collectProducts(child, found));
};

// Generic tool-calling loop shared by the shopper and admin assistants.
const runAssistant = async ({ instructions, message, history = [], tools, executeTool }) => {
  const openai = getOpenAI();
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
  const found = new Map();
  let input = [...history, { role: "user", content: message }];
  let response = await openai.responses.create({ model, instructions, input, tools });

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const calls = response.output.filter((item) => item.type === "function_call");
    if (!calls.length) break;
    input = [...input, ...response.output];
    for (const call of calls) {
      let result;
      try {
        result = await executeTool(call.name, JSON.parse(call.arguments || "{}"));
      } catch (error) {
        console.error(`AI tool ${call.name} failed:`, error.message);
        result = { error: "Tool failed. Tell the user the data is unavailable." };
      }
      collectProducts(result, found);
      input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(result) });
    }
    response = await openai.responses.create({ model, instructions, input, tools });
  }

  const reply = response.output_text || "I couldn't generate a response.";
  // Only show cards for products the assistant actually mentions in its reply.
  const lower = reply.toLowerCase();
  const products = [...found.values()].filter((p) => lower.includes(String(p.name).toLowerCase())).slice(0, MAX_CARDS);
  return { reply, products };
};

module.exports = runAssistant;
