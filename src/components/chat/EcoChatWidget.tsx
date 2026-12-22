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
  text: "Ask about waste categories, recycling preparation, or how Eco Cycle pickups work.",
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
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      {open ? (
        <div
          role="dialog"
          aria-label="Eco Cycle Recycling Assistant"
          className="flex h-[min(460px,calc(100dvh-6rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm sm:w-[calc(100vw-2.5rem)]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Bot className="size-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-none text-foreground">
                  Eco Assistant
                </p>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  Recycling and workflow guide
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Close chat"
            >
              <X className="size-4" strokeWidth={1.75} />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-background p-4">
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
                    "max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
                    message.role === "user"
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : "rounded-bl-sm border border-border bg-card text-foreground",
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
                    className="rounded-lg border border-border bg-card px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}

            {sending ? (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin text-primary" strokeWidth={1.75} />
                  Thinking...
                </div>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            ) : null}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border bg-card p-3"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a recycling question"
              className="h-10 rounded-lg border-border bg-card text-sm"
              disabled={sending}
            />
            <Button
              type="submit"
              size="icon"
              className="size-10 shrink-0 rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              disabled={sending || !input.trim()}
              aria-label="Send message"
            >
              <Send className="size-4" strokeWidth={1.75} />
            </Button>
          </form>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-label={open ? "Close Eco Assistant" : "Open Eco Assistant"}
      >
        {open ? (
          <X className="size-4" strokeWidth={1.75} />
        ) : (
          <MessageCircle className="size-4" strokeWidth={1.75} />
        )}
        <span className="hidden sm:inline">{open ? "Close" : "Eco Assistant"}</span>
      </button>
    </div>
  );
}
