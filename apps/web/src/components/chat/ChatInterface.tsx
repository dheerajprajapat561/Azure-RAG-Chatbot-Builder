"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  ChevronRight,
  Copy,
  FileText,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

interface MessageConfidence {
  level: "high" | "medium" | "low";
  score: number;
  reason: string;
}

interface MessageRetrieval {
  originalQuery: string;
  normalizedQuery: string;
  standaloneQuery?: string;
  retrievalQueries: string[];
  rerankedResultCount: number;
  topScore: number;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Array<{
    documentName?: string;
    content: string;
    pageNumber?: number;
    relevanceScore: number;
    chunkId?: string;
  }>;
  liked?: boolean;
  confidence?: MessageConfidence;
  retrieval?: MessageRetrieval;
  model?: string;
  timestamp: Date;
}

type StreamEvent =
  | { type: "token"; data: string }
  | { type: "metadata"; data: Record<string, unknown> }
  | { type: "done"; messageId?: string; confidence?: MessageConfidence; retrieval?: MessageRetrieval; model?: string }
  | { type: "error"; error?: string };

function parseStreamEvents(buffer: string): {
  events: StreamEvent[];
  remainder: string;
} {
  const frames = buffer.split("\n\n");
  const remainder = frames.pop() || "";
  const events: StreamEvent[] = [];

  for (const frame of frames) {
    const payload = frame
      .split("\n")
      .filter((line) => line.startsWith("data: "))
      .map((line) => line.slice(6))
      .join("\n")
      .trim();

    if (!payload) {
      continue;
    }

    try {
      events.push(JSON.parse(payload) as StreamEvent);
    } catch {
      continue;
    }
  }

  return { events, remainder };
}

function confidenceClasses(level: MessageConfidence["level"]): string {
  if (level === "high") {
    return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
  }

  if (level === "medium") {
    return "border-amber-300/25 bg-amber-300/10 text-amber-100";
  }

  return "border-rose-400/25 bg-rose-400/10 text-rose-200";
}

interface ChatInterfaceProps {
  companyId: string;
  conversationId?: string;
  className?: string;
  showHeader?: boolean;
  height?: string;
  mode?: "demo" | "rag";
  userId?: string;
  authToken?: string | null;
  title?: string;
  subtitle?: string;
  initialAssistantMessage?: string;
  suggestions?: string[];
  placeholder?: string;
}

export function ChatInterface({
  companyId,
  conversationId,
  className = "",
  showHeader = true,
  height = "700px",
  mode = "demo",
  userId = "demo-user",
  authToken = null,
  title = "AI Assistant",
  subtitle,
  initialAssistantMessage,
  suggestions: suggestionOverrides,
  placeholder = "Ask a focused product, pricing, onboarding or support question...",
}: ChatInterfaceProps) {
  const requestHeaders: HeadersInit = {
    "Content-Type": "application/json",
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
  };

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        initialAssistantMessage ||
        "Welcome. Ask about pricing, implementation, onboarding, security, or the product workflow. In RAG mode I will stream grounded answers with citations and confidence signals when documents are available.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationState, setConversationState] = useState<string | undefined>(conversationId);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const suggestions =
    suggestionOverrides || [
      "What does this platform do for support teams?",
      "How would I onboard company documents?",
      "Summarize the pricing model.",
      "What makes the stack production-ready?",
    ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const ensureConversation = async () => {
    if (mode !== "rag") {
      return undefined;
    }

    if (conversationState) {
      return conversationState;
    }

    const response = await fetch(`/api/v1/chat/${companyId}/conversations`, {
      method: "POST",
      headers: requestHeaders,
      body: JSON.stringify({
        userId,
        title: "Demo conversation",
      }),
    });

    const data = await response.json();
    if (!data.success) {
      throw new Error("Failed to create conversation");
    }

    setConversationState(data.data.id);
    return data.data.id as string;
  };

  const submitMessage = async (value: string) => {
    if (!value.trim() || isLoading) {
      return;
    }

    const trimmedValue = value.trim();

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: trimmedValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    let pendingAssistantId: string | null = null;

    try {
      if (mode === "demo") {
        const history = messages
          .filter((message) => message.id !== "welcome")
          .map((message) => ({
            role: message.role,
            content: message.content,
          }));

        const response = await fetch("/api/v1/groq/chat", {
          method: "POST",
          headers: requestHeaders,
          body: JSON.stringify({ message: trimmedValue, history }),
        });

        const data = await response.json();
        if (!data.success) {
          throw new Error(data.error || "Failed to get response");
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-assistant`,
            role: "assistant",
            content: data.response,
            timestamp: new Date(),
          },
        ]);
      } else {
        const resolvedConversationId = await ensureConversation();
        const assistantPlaceholderId = `${Date.now()}-assistant-pending`;
        pendingAssistantId = assistantPlaceholderId;

        setMessages((prev) => [
          ...prev,
          {
            id: assistantPlaceholderId,
            role: "assistant",
            content: "",
            timestamp: new Date(),
          },
        ]);

        const response = await fetch(`/api/v1/chat/${companyId}/messages/stream`, {
          method: "POST",
          headers: requestHeaders,
          body: JSON.stringify({
            conversationId: resolvedConversationId,
            message: trimmedValue,
            userId,
          }),
        });

        if (!response.ok || !response.body) {
          throw new Error("Failed to start streamed response");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value: chunk, done } = await reader.read();
          if (done) {
            break;
          }

          buffer += decoder.decode(chunk, { stream: true });
          const parsed = parseStreamEvents(buffer);
          buffer = parsed.remainder;

          for (const event of parsed.events) {
            if (event.type === "token") {
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantPlaceholderId
                    ? { ...message, content: message.content + event.data }
                    : message
                )
              );
              continue;
            }

            if (event.type === "metadata") {
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantPlaceholderId
                    ? {
                        ...message,
                        sources: Array.isArray(event.data.sources)
                          ? (event.data.sources as Message["sources"])
                          : message.sources,
                        confidence: event.data.confidence as MessageConfidence | undefined,
                        retrieval: event.data.retrieval as MessageRetrieval | undefined,
                        model:
                          typeof event.data.model === "string"
                            ? event.data.model
                            : message.model,
                      }
                    : message
                )
              );
              continue;
            }

            if (event.type === "done") {
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantPlaceholderId
                    ? {
                        ...message,
                        id: event.messageId || message.id,
                        confidence: event.confidence || message.confidence,
                        retrieval: event.retrieval || message.retrieval,
                        model: event.model || message.model,
                      }
                    : message
                )
              );
              pendingAssistantId = event.messageId || assistantPlaceholderId;
              continue;
            }

            if (event.type === "error") {
              throw new Error(event.error || "Failed to generate response");
            }
          }
        }
      }
    } catch (error) {
      if (pendingAssistantId) {
        setMessages((prev) => prev.filter((message) => message.id !== pendingAssistantId));
      }

      toast({
        title: "Request failed",
        description: error instanceof Error ? error.message : "Unable to send message",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    await submitMessage(input);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard" });
  };

  const provideFeedback = async (messageId: string, liked: boolean) => {
    if (mode !== "rag") {
      toast({ title: "Feedback saved locally for demo mode" });
      setMessages((prev) =>
        prev.map((msg) => (msg.id === messageId ? { ...msg, liked } : msg))
      );
      return;
    }

    try {
      await fetch(`/api/v1/chat/messages/${messageId}/feedback`, {
        method: "POST",
        headers: requestHeaders,
        body: JSON.stringify({ liked }),
      });

      setMessages((prev) =>
        prev.map((msg) => (msg.id === messageId ? { ...msg, liked } : msg))
      );

      toast({ title: "Thank you for your feedback!" });
    } catch (error) {
      console.error("Failed to submit feedback", error);
    }
  };

  return (
    <Card
      className={cn(
        "flex flex-col overflow-hidden rounded-[2rem] border-border/60 dark:border-white/10 bg-slate-950/60 shadow-2xl shadow-black/25 backdrop-blur-xl",
        className
      )}
      style={{ height }}
    >
      {showHeader && (
        <div className="flex items-center justify-between border-b border-border/60 dark:border-white/10 bg-background/65 dark:bg-white/[0.03] p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-amber-300 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display flex items-center gap-2 text-lg font-semibold text-foreground">
                  {title}
                <Sparkles className="h-4 w-4 text-cyan-300" />
              </h3>
              <p className="text-xs text-muted-foreground/80">
                  {subtitle || (mode === "demo" ? "Live Groq-backed demo assistant" : "RAG mode with citations")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Online
          </div>
        </div>
      )}

      <div className="border-b border-border/60 dark:border-white/10 bg-background/60 dark:bg-white/[0.02] px-5 py-3">
        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="rounded-full border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] px-3 py-2 text-left text-xs text-muted-foreground transition hover:border-cyan-400/20 hover:bg-muted dark:hover:bg-white/[0.07] hover:text-foreground"
              onClick={() => void submitMessage(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6 scrollbar-thin">
        <div className="space-y-5">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex gap-3 message-enter",
                message.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              {message.role === "assistant" && (
                <div className="mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-2xl bg-white/[0.06] text-cyan-300">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={cn(
                  "max-w-[82%] rounded-[1.5rem] border px-4 py-4 shadow-lg",
                  message.role === "user"
                    ? "border-cyan-400/20 bg-gradient-to-br from-cyan-400 to-sky-500 text-slate-950 shadow-cyan-500/20"
                    : "border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] text-foreground shadow-black/10"
                )}
              >
                <div className="whitespace-pre-wrap text-sm leading-7">{message.content}</div>

                {message.role === "assistant" && (message.confidence || message.model) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground/80">
                    {message.confidence && (
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-1 font-medium",
                          confidenceClasses(message.confidence.level)
                        )}
                      >
                        {message.confidence.level} confidence
                      </span>
                    )}

                    {message.retrieval?.standaloneQuery &&
                      message.retrieval.standaloneQuery !== message.retrieval.normalizedQuery && (
                        <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-cyan-200">
                          Context-expanded query
                        </span>
                      )}

                    {message.model && (
                      <span className="rounded-full border border-border/60 dark:border-white/10 bg-background/65 px-2.5 py-1 text-muted-foreground/90">
                        {message.model}
                      </span>
                    )}
                  </div>
                )}

                {message.role === "assistant" && message.confidence?.reason && (
                  <div className="mt-3 text-xs leading-6 text-muted-foreground/80">
                    {message.confidence.reason}
                  </div>
                )}

                {message.sources && message.sources.length > 0 && (
                  <div className="mt-4 rounded-2xl border border-border/60 dark:border-white/10 bg-slate-950/40 p-3">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground/80">
                      <FileText className="h-3.5 w-3.5" />
                      Sources
                    </div>
                    <div className="space-y-2">
                      {message.sources.slice(0, 3).map((source, sourceIndex) => (
                        <div key={sourceIndex} className="rounded-xl border border-border/60 dark:border-white/10 bg-background/65 dark:bg-white/[0.03] p-3 text-xs text-muted-foreground">
                          <div className="flex items-center justify-between gap-3">
                            <div className="font-medium text-foreground">{source.documentName || "Document snippet"}</div>
                            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
                              Score {source.relevanceScore.toFixed(2)}
                            </div>
                          </div>
                          {typeof source.pageNumber === "number" && (
                            <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
                              Page {source.pageNumber}
                            </div>
                          )}
                          <div className="mt-1 line-clamp-2 text-muted-foreground/80">{source.content}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 flex items-center gap-1 border-t border-border/60 dark:border-white/10 pt-3 text-muted-foreground/80">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(message.content)}
                    className="h-8 rounded-full px-2 text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                    title="Copy"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>

                  {message.role === "assistant" && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => provideFeedback(message.id, true)}
                        className={cn(
                          "h-8 rounded-full px-2 text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground",
                          message.liked === true && "text-emerald-300"
                        )}
                        title="Helpful"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => provideFeedback(message.id, false)}
                        className={cn(
                          "h-8 rounded-full px-2 text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground",
                          message.liked === false && "text-rose-300"
                        )}
                        title="Not helpful"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}

                  <span className="ml-auto text-[11px] uppercase tracking-[0.18em] text-slate-500">
                    {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>

              {message.role === "user" && (
                <div className="mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-2xl border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] text-foreground">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3 message-enter">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/[0.06] text-cyan-300">
                <Bot className="h-4 w-4 animate-pulse" />
              </div>
              <div className="rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] px-4 py-4">
                <div className="flex gap-1.5">
                  <div className="loading-dot h-2.5 w-2.5 rounded-full bg-cyan-300" />
                  <div className="loading-dot h-2.5 w-2.5 rounded-full bg-cyan-300" />
                  <div className="loading-dot h-2.5 w-2.5 rounded-full bg-cyan-300" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="border-t border-border/60 dark:border-white/10 bg-background/65 dark:bg-white/[0.03] p-4">
        <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground/80">
          <ShieldCheck className="h-4 w-4 text-cyan-300" />
          {mode === "demo"
            ? "Demo mode uses the live Groq route so the chat is available even without indexed documents."
            : "RAG mode streams grounded answers, surfaces confidence, and returns citations when document data is available."}
        </div>

        <div className="flex gap-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            placeholder={placeholder}
            disabled={isLoading}
            className="h-12 rounded-full border-border/60 dark:border-white/10 bg-slate-950/70 px-5 text-foreground placeholder:text-slate-500 focus-visible:ring-cyan-400"
          />
          <Button
            onClick={() => void sendMessage()}
            disabled={isLoading || !input.trim()}
            className="h-12 rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 px-5 text-slate-950 hover:opacity-90"
          >
            Send
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>Enter to send. Use concise questions for faster answers.</span>
          <span>{mode === "demo" ? "Live demo model" : "RAG streaming mode"}</span>
        </div>
      </div>
    </Card>
  );
}

