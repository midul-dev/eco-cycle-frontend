"use client";

import { Bot, Loader2, MessageCircle, Send, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";

interface ChatMessage {
  role: "user" | "model";
  text: string;
}

const QUICK_PROMPTS = [
  "How should I prepare plastic bottles?",
  "How does Eco Cycle pickup work?",
  "Tips to reduce household waste",
];

const INITIAL_MESSAGE: ChatMessage = {
  role: "model",
  text: "Hi! I am the Eco Cycle Recycling Assistant. Ask me about waste categories, recycling preparation, or how pickups work.",
};

const OPEN_ECO_CHAT_EVENT = "eco-chat:open";

export function openEcoChat() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_ECO_CHAT_EVENT));
  }
}

export function EcoChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, sending]);

  useEffect(() => {
    function handleOpen() {
      setOpen(true);
    }
    window.addEventListener(OPEN_ECO_CHAT_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_ECO_CHAT_EVENT, handleOpen);
  }, []);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || sending) return;

    const nextHistory: ChatMessage[] = [...messages, { role: "user", text }];
    setMessages(nextHistory);
    setInput("");
    setError(null);
    setSending(true);

    try {
      const apiMessages = nextHistory.slice(1); // Skip greeting so Gemini starts with user turn
      const res = await apiFetch<{ reply: string }>("/ai/chat", {
        method: "POST",
        requireAuth: false,
        body: JSON.stringify({ messages: apiMessages }),
      });
      setMessages((prev) => [...prev, { role: "model", text: res.data.reply }]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach the recycling assistant. Please try again.",
      );
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open ? (
        <div
          role="dialog"
          aria-label="Eco Cycle Recycling Assistant"
          className="flex h-[460px] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-[#d6e0d7] bg-white shadow-xl"
        >
          <div className="flex items-center justify-between bg-[#122a1f] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Bot className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold leading-none">Eco Assistant</p>
                <p className="mt-1 text-[11px] text-emerald-200">Recycling &amp; workflow guide</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-emerald-100 hover:bg-white/10 hover:text-white"
              aria-label="Close chat"
            >
              <X className="size-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#f7f8f5] p-3.5">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap",
                    message.role === "user"
                      ? "bg-emerald-700 text-white rounded-br-sm"
                      : "bg-white border border-[#e0e6e0] text-[#11221a] rounded-bl-sm",
                  )}
                >
                  {message.text}
                </div>
              </div>
            ))}

            {messages.length === 1 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] text-emerald-800 hover:bg-emerald-50 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}

            {sending ? (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-[#e0e6e0] bg-white px-3.5 py-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin text-emerald-700" />
                  Thinking...
                </div>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t bg-white p-3">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a recycling question..."
              className="h-9 text-xs"
              disabled={sending}
            />
            <Button
              type="submit"
              size="icon-sm"
              className="size-9 shrink-0 bg-emerald-700 text-white hover:bg-emerald-800"
              disabled={sending || !input.trim()}
              aria-label="Send message"
            >
              <Send className="size-4" />
            </Button>
          </form>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-12 items-center gap-2 rounded-full bg-emerald-700 px-4 text-sm font-medium text-white shadow-lg transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50"
        aria-label={open ? "Close Eco Assistant" : "Open Eco Assistant"}
      >
        {open ? <X className="size-5" /> : <MessageCircle className="size-5" />}
        <span className="hidden sm:inline">{open ? "Close" : "Eco Assistant"}</span>
      </button>
    </div>
  );
}
