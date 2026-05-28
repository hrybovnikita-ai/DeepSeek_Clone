import "./SideBar.css";
import DeepSeek_logo from "../../assets/DeepSeek_logo.png";
import { useEffect, useState } from "react";

const suggestions = [
  "What can you help me build today?",
  "Write a React component for a login page.",
  "Explain JavaScript promises in simple words.",
  "Create a clean landing page headline.",
];

async function requestJson(url, options) {
  const response = await fetch(url, options);
  const contentType = response.headers.get("content-type") || "";
  const rawText = await response.text();
  const isJson = contentType.includes("application/json");
  const data = isJson && rawText ? JSON.parse(rawText) : null;

  if (!response.ok) {
    if (!isJson) {
      throw new Error(
        "Backend route is missing or the server was not restarted. Restart backend on port 3000."
      );
    }
    throw new Error(data?.error || "Request failed.");
  }

  if (!isJson) {
    throw new Error("Server returned an invalid response format.");
  }

  return data;
}

function renderInlineCode(text) {
  const parts = text.split(/(`[^`]+`)/g);

  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={index} className="inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function renderMessageContent(content) {
  const blocks = content.split(/```([\w-]*)\n?([\s\S]*?)```/g);
  const elements = [];

  for (let index = 0; index < blocks.length; index += 3) {
    const textBlock = blocks[index];

    if (textBlock?.trim()) {
      const paragraphs = textBlock.trim().split(/\n\s*\n/).filter(Boolean);
      paragraphs.forEach((paragraph, paragraphIndex) => {
        elements.push(
          <p key={`text-${index}-${paragraphIndex}`} className="message-paragraph">
            {renderInlineCode(paragraph)}
          </p>
        );
      });
    }

    const language = blocks[index + 1];
    const code = blocks[index + 2];

    if (typeof code === "string") {
      elements.push(
        <div key={`code-${index}`} className="code-block">
          {language ? <div className="code-language">{language}</div> : null}
          <pre>
            <code>{code.trim()}</code>
          </pre>
        </div>
      );
    }
  }

  if (elements.length === 0) {
    return <p className="message-paragraph">{renderInlineCode(content)}</p>;
  }

  return elements;
}

function MessageBubble({ role, content }) {
  return (
    <div className={`message-row ${role === "user" ? "is-user" : "is-assistant"}`}>
      <div className={`message-bubble ${role}`}>
        {role === "assistant" ? renderMessageContent(content) : content}
      </div>
    </div>
  );
}

export default function SideBar({ userEmail, onLogout }) {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState([]);
  const [statusMessage, setStatusMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    let isActive = true;

    async function loadMessages() {
      try {
        const data = await requestJson(
          `/api/messages?userEmail=${encodeURIComponent(userEmail)}`
        );
        if (isActive) {
          setMessages(data.messages || []);
        }
      } catch (error) {
        if (isActive) {
          setStatusMessage(error.message || "Unable to load messages.");
        }
      }
    }

    if (userEmail) {
      loadMessages();
    }

    return () => {
      isActive = false;
    };
  }, [userEmail]);

  async function handleSend(nextMessage) {
    const trimmedMessage = nextMessage.trim();
    if (!trimmedMessage || isSending) return;

    setIsSending(true);
    setStatusMessage("");
    setPrompt("");

    const placeholderId = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: Date.now() - 1, role: "user", content: trimmedMessage },
      { id: placeholderId, role: "assistant", content: "" },
    ]);

    try {
      const response = await fetch("/api/chat-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userEmail, message: trimmedMessage }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (raw === "[DONE]") continue;
          try {
            const { token } = JSON.parse(raw);
            if (token) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === placeholderId ? { ...m, content: m.content + token } : m
                )
              );
            }
          } catch {
            console.log('Hello')
          }
        }
      }
    } catch (error) {
      setStatusMessage(error.message || "Unable to send message.");
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    handleSend(prompt);
  }

  function handleNewChat() {
    setMessages([]);
    setPrompt("");
    setStatusMessage("Start a fresh conversation below.");
  }

  const showEmptyState = messages.length === 0;

  return (
    <div className="sidebar-page">
      <aside className="sidebar-card">
        <img src={DeepSeek_logo} className="deepseek_img" alt="deepseek" />

        <button className="new-chat" type="button" onClick={handleNewChat}>
          <span className="new-chat-icon">+</span>
          <span>New chat</span>
        </button>

        <div className="sidebar-history">
          <p className="sidebar-label">Recent prompts</p>
          {messages
            .filter((item) => item.role === "user")
            .slice(-3)
            .map((item) => (
              <button key={item.id} className="history-item" type="button">
                {item.content}
              </button>
            ))}
        </div>

        <div className="sidebar-account">
          <p className="sidebar-account-label">Your account</p>
          <div className="sidebar-account-card">
            <div className="account-avatar">
              {(userEmail || "U").slice(0, 1).toUpperCase()}
            </div>
            <div className="account-text">
              <span className="account-title">Signed in</span>
              <span className="account-email">{userEmail || "User"}</span>
            </div>
          </div>
          <button className="logout-button" type="button" onClick={onLogout}>
            Log out
          </button>
        </div>
      </aside>

      <main className="chat-home">
        <div className="chat-topbar">
          <span className="user-badge">{userEmail || "User"}</span>
        </div>

        {showEmptyState ? (
          <>
            <div className="chat-hero">
              <p className="chat-kicker">Hi, I'm DeepSeek.</p>
              <h1>How can I help you today?</h1>
              <p className="chat-subtitle">
                Start a new conversation, ask a question, or continue building
                your DeepSeek clone.
              </p>
            </div>

            <div className="suggestion-grid">
              {suggestions.map((item) => (
                <button
                  key={item}
                  className="suggestion-card"
                  type="button"
                  onClick={() => handleSend(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="messages-panel">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                role={message.role}
                content={message.content}
              />
            ))}
          </div>
        )}

        {statusMessage ? <p className="chat-status">{statusMessage}</p> : null}

        <form className="composer" onSubmit={handleSubmit}>
          <input
            type="text"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Message DeepSeek"
            aria-label="Message DeepSeek"
          />
          <button type="submit" disabled={isSending}>
            {isSending ? "Sending..." : "Send"}
          </button>
        </form>
      </main>
    </div>
  );
}