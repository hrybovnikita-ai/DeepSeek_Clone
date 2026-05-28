import { hashPassword, normalizeIdentifier, verifyPassword } from "./auth.js";
import {
  insertUser,
  selectRecentMessages,
  selectUserByEmail,
} from "./repositories.js";
import { saveChatAndReply, streamChatAndReply } from "./chat-service.js";

export function registerRoutes(app) {
  app.get("/", (req, res) => {
    res.send("Welcome do you need a help ?");
    console.log("Welcome back user!");
  });

  app.get("/health", (req, res) => {
    res.status(200).json({
      ok: true,
      message: "DeepSeek backend is running.",
      routes: ["/register", "/login", "/messages", "/chat", "/chat-stream", "/task"],
    });
  });

  app.get("/greetings", (req, res) => {
    res.send("Hello I'm DeepSeek! Can I help you ?");
    console.log("Hello");
  });

  app.post("/register", (req, res) => {
    const identifier = normalizeIdentifier(req.body.identifier);
    const password = req.body.password?.trim();

    if (!identifier || !password) {
      return res.status(400).json({ error: "Identifier and password are required." });
    }

    const existingUser = selectUserByEmail.get(identifier);

    if (existingUser) {
      return res.status(409).json({ error: "This account already exists. Please log in." });
    }

    insertUser.run({ email: identifier, password_hash: hashPassword(password) });

    res.status(201).json({ message: "Registration successful.", user: { email: identifier } });
  });

  app.post("/login", (req, res) => {
    const identifier = normalizeIdentifier(req.body.identifier);
    const password = req.body.password?.trim();

    if (!identifier || !password) {
      return res.status(400).json({ error: "Identifier and password are required." });
    }

    const user = selectUserByEmail.get(identifier);

    if (!user) {
      return res.status(404).json({ error: "Account not found. Create a user in SQL first or add sign up." });
    }

    if (!verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: "Incorrect password." });
    }

    res.status(200).json({ message: "Login successful.", user: { email: user.email } });
  });

  app.get("/messages", (req, res) => {
    const userEmail = normalizeIdentifier(req.query.userEmail);

    if (!userEmail) {
      return res.status(400).json({ error: "userEmail is required." });
    }

    const user = selectUserByEmail.get(userEmail);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const messages = selectRecentMessages.all(userEmail).reverse();
    res.status(200).json({ messages });
  });

  app.post("/chat", async (req, res) => {
    const userEmail = normalizeIdentifier(req.body.userEmail);
    const message = req.body.message?.trim();

    if (!userEmail || !message) {
      return res.status(400).json({ error: "userEmail and message are required." });
    }

    const user = selectUserByEmail.get(userEmail);

    if (!user) {
      return res.status(401).json({ error: "You must log in with a registered SQL user first." });
    }

    const result = await saveChatAndReply(userEmail, message);
    res.status(201).json(result);
  });

  app.post("/chat-stream", async (req, res) => {
    const userEmail = normalizeIdentifier(req.body.userEmail);
    const message = req.body.message?.trim();

    if (!userEmail || !message) {
      return res.status(400).json({ error: "userEmail and message are required." });
    }

    const user = selectUserByEmail.get(userEmail);

    if (!user) {
      return res.status(401).json({ error: "You must log in with a registered SQL user first." });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    await streamChatAndReply(userEmail, message, res);
  });

  app.post("/task", (req, res) => {
    const data = req.body;

    if (!data || !data.title) {
      return res.status(400).json({ error: "Enter Your name task please! " });
    }

    console.log("Server is get new task:", data);

    res.status(201).json({ message: "Task is full get from server!", receivedTask: data });
  });
}