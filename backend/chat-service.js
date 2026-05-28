import {
  insertMessage,
  selectRecentMessages,
} from "./repositories.js";
import {
  OPENROUTER_API_KEY,
  OPENROUTER_MODEL,
  OPENROUTER_URL,
} from "./config.js";

function buildFallbackReply(message) {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("hello") || lowerMessage.includes("hi")) {
    return "Hello! What would you like to build or learn today?";
  }

  if (lowerMessage.includes("react")) {
    return "I can help with React. Do you want a component, state help, routing, or styling?";
  }

  if (lowerMessage.includes("sql") || lowerMessage.includes("database")) {
    return "SQL is ready in your project now. Do you want to save users, chat history, or both?";
  }

  if (lowerMessage.includes("login")) {
    return "I can help improve the login flow. Do you want validation, database users, or a real sign-up system?";
  }

  if (lowerMessage.includes("?")) {
    return "That is a good question. Can you share a little more detail so I can help better?";
  }

  return `You said: "${message}". Do you want me to help you code this, design it, or explain it?`;
}

export async function generateAssistantReply(userEmail, message) {
  if (!OPENROUTER_API_KEY) {
    return buildFallbackReply(message);
  }

  const recentMessages = selectRecentMessages.all(userEmail).reverse();
  const conversation = recentMessages.map((item) => ({
    role: item.role,
    content: item.content,
  }));

  conversation.push({
    role: "user",
    content: message,
  });

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:5173",
        "X-Title": "DeepSeek Clone",
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are a helpful DeepSeek-style assistant for a coding clone app. Answer clearly and cleanly. When you provide code, always use fenced markdown code blocks with the correct language tag like ```js or ```cpp. Keep explanations outside the code block and ask follow-up questions when useful.",
          },
          ...conversation,
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const apiError =
        data?.error?.message || data?.error || "Model request failed.";
      throw new Error(apiError);
    }

    return (
      data?.choices?.[0]?.message?.content?.trim() ||
      "I received your message, but I could not generate a response."
    );
  } catch (error) {
    console.error("OpenRouter request failed:", error.message);
    return buildFallbackReply(message);
  }
}

export async function saveChatAndReply(userEmail, message) {
  insertMessage.run({
    user_email: userEmail,
    role: "user",
    content: message,
  });

  const reply = await generateAssistantReply(userEmail, message);

  insertMessage.run({
    user_email: userEmail,
    role: "assistant",
    content: reply,
  });

  return {
    reply,
    messages: selectRecentMessages.all(userEmail).reverse(),
  };
}

export async function streamChatAndReply(userEmail, message, res) {
  insertMessage.run({ user_email: userEmail, role: "user", content: message });

  if (!OPENROUTER_API_KEY) {
    const reply = buildFallbackReply(message);
    insertMessage.run({ user_email: userEmail, role: "assistant", content: reply });
    res.write(`data: ${JSON.stringify({ token: reply })}\n\n`);
    res.write(`data: [DONE]\n\n`);
    res.end();
    return;
  }

  const recentMessages = selectRecentMessages.all(userEmail).reverse();
  const conversation = recentMessages.map((item) => ({ role: item.role, content: item.content }));
  conversation.push({ role: "user", content: message });

  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:5173",
      "X-Title": "DeepSeek Clone",
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      stream: true,
      messages: [
        {
          role: "system",
          content:
            "You are a helpful DeepSeek-style assistant for a coding clone app. Answer clearly and cleanly. When you provide code, always use fenced markdown code blocks with the correct language tag like ```js or ```cpp. Keep explanations outside the code block and ask follow-up questions when useful.",
        },
        ...conversation,
      ],
    }),
  });

  let fullReply = "";

  for await (const chunk of response.body) {
    const lines = Buffer.from(chunk).toString("utf-8").split("\n");
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const raw = line.slice(6).trim();
      if (raw === "[DONE]") continue;
      try {
        const parsed = JSON.parse(raw);
        const token = parsed?.choices?.[0]?.delta?.content;
        if (token) {
          fullReply += token;
          res.write(`data: ${JSON.stringify({ token })}\n\n`);
        }
      } catch {}
    }
  }

  insertMessage.run({ user_email: userEmail, role: "assistant", content: fullReply });
  res.write(`data: [DONE]\n\n`);
  res.end();
}