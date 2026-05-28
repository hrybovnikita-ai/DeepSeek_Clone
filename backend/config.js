import dotenv from "dotenv";

dotenv.config();

export const PORT = 3000;
export const OPENROUTER_API_KEY =
  process.env.OPENROUTER_API_KEY ||
  process.env.DEEPSEEK_CLONE ||
  process.env.DeepSeek_Clone;
export const OPENROUTER_MODEL =
  process.env.OPENROUTER_MODEL || "deepseek/deepseek-chat-v3-0324";
export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
