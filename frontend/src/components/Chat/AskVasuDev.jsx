import React, { useState } from "react";
import ChatMessage from "./ChatMessage";
import { useGroq } from "../../hooks/useGroq";

export default function AskVasuDev() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Namaste. I'm VasuDev. Ask me anything about world events — countries, conflicts, disasters, politics, sports, science. I'll present multiple perspectives where they matter.",
    },
  ]);
  const { ask, loading } = useGroq();

  async function handleSend(e) {
    e?.preventDefault();
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    const reply = await ask(input, messages.slice(-10));
    setMessages([...next, { role: "assistant", content: reply || "(no response)" }]);
  }

  return (
    <div className="chat-shell">
      <div className="chat-messages">
        {messages.map((m, i) => (
          <ChatMessage key={i} role={m.role} content={m.content} />
        ))}
        {loading && (
          <div className="chat-msg assistant" style={{ opacity: 0.6 }}>
            VasuDev is thinking…
          </div>
        )}
      </div>
      <form className="chat-input-row" onSubmit={handleSend}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything about the world…"
        />
        <button type="submit" disabled={loading}>Send</button>
      </form>
    </div>
  );
}
