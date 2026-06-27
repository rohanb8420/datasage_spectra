"use client";
import { useQuery, useMutation } from "@tanstack/react-query";
import { aiApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Send, Bot, User, Loader2, Sparkles, Database, AlertCircle, RotateCcw, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  tools_used?: string[];
  follow_ups?: string[];
  timestamp: Date;
}

const FALLBACK_EXAMPLES = [
  "Which vendors increased prices the most this quarter?",
  "Which tenders have low margins?",
  "Which customers have overdue balances and active opportunities?",
  "Forecast oxygen demand for the next three months.",
  "Which purchase orders are likely to be late?",
  "Why did gross margin decline last month?",
];

function ToolsUsedPill({ tools }: { tools: string[] }) {
  if (!tools.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {tools.map(t => (
        <span key={t} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs bg-accent/10 text-accent border border-accent/20">
          <Database className="h-2.5 w-2.5" />
          {t.replace(/_/g, " ")}
        </span>
      ))}
    </div>
  );
}

function MessageBubble({ msg, onFollowUp }: { msg: Message; onFollowUp: (q: string) => void }) {
  const isUser = msg.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}
    >
      <div className={cn("w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5", isUser ? "bg-accent/20" : "bg-bg-elevated border border-border")}>
        {isUser ? <User className="h-3.5 w-3.5 text-accent" /> : <Bot className="h-3.5 w-3.5 text-muted-foreground" />}
      </div>

      <div className={cn("flex-1", isUser ? "max-w-[70%] ml-auto" : "max-w-[85%]")}>
        <div className={cn(
          "rounded-xl px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "bg-accent/15 text-text-primary border border-accent/20 rounded-tr-none"
            : "bg-bg-surface border border-border rounded-tl-none text-text-primary"
        )}>
          <div className="whitespace-pre-wrap">{msg.content}</div>
          {!isUser && msg.tools_used && <ToolsUsedPill tools={msg.tools_used} />}
        </div>

        {!isUser && msg.follow_ups && msg.follow_ups.length > 0 && (
          <div className="mt-2 space-y-1">
            {msg.follow_ups.map((q, i) => (
              <button
                key={i}
                onClick={() => onFollowUp(q)}
                className="flex items-center gap-2 text-2xs text-muted-foreground hover:text-text-primary transition-colors group"
              >
                <ArrowRight className="h-3 w-3 text-accent shrink-0 group-hover:translate-x-0.5 transition-transform" />
                {q}
              </button>
            ))}
          </div>
        )}

        <p className="text-2xs text-muted-foreground mt-1 px-1">
          {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </motion.div>
  );
}

export default function AIAnalystPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: examplesData } = useQuery({
    queryKey: ["ai-examples"],
    queryFn: () => aiApi.examples(),
  });

  const examples: string[] = (examplesData as string[]) || FALLBACK_EXAMPLES;

  const { mutate: sendQuery, isPending } = useMutation({
    mutationFn: (prompt: string) => aiApi.query({ prompt }),
    onSuccess: (data: any) => {
      const assistantMsg: Message = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: data.answer || "Analysis complete.",
        tools_used: data.tools_used || [],
        follow_ups: data.follow_up_suggestions || [],
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMsg]);
    },
    onError: () => {
      toast.error("Query failed. Please try again.");
      setMessages(prev => prev.filter(m => m.role !== "user" || prev.indexOf(m) < prev.length - 1));
    },
  });

  const handleSend = (prompt?: string) => {
    const text = (prompt || input).trim();
    if (!text || isPending) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    sendQuery(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isPending]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-[calc(100vh-48px)]">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-text-primary">AI Analyst</h1>
              <p className="text-xs text-muted-foreground">Ask questions about your business in natural language</p>
            </div>
          </div>
          {messages.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setMessages([])}>
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              New Chat
            </Button>
          )}
        </div>
      </div>

      {/* Security notice */}
      {isEmpty && (
        <div className="px-6 pt-4">
          <div className="flex items-start gap-2 p-3 rounded-lg bg-bg-surface border border-border">
            <AlertCircle className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground">
              AI Analyst uses controlled backend tools with parameterized database queries. No arbitrary SQL is executed — all data access is validated and role-filtered.
            </p>
          </div>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-auto px-6 py-4 space-y-5">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center">
            <Sparkles className="h-10 w-10 text-accent/40 mb-4" />
            <h2 className="text-base font-semibold text-text-primary mb-1">What would you like to analyse?</h2>
            <p className="text-xs text-muted-foreground mb-6">Use natural language to query sales, procurement, customers and forecasts.</p>
            <div className="grid grid-cols-2 gap-2 max-w-2xl w-full">
              {examples.slice(0, 6).map((p, i) => (
                <button
                  key={i}
                  className="text-left p-3 rounded-lg bg-bg-surface border border-border hover:border-accent/50 hover:bg-bg-elevated transition-colors"
                  onClick={() => handleSend(p)}
                >
                  <p className="text-xs text-text-secondary line-clamp-2">{p}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map(msg => (
              <MessageBubble
                key={msg.id}
                msg={msg}
                onFollowUp={q => handleSend(q)}
              />
            ))}
            {isPending && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-bg-elevated border border-border flex items-center justify-center shrink-0">
                  <Bot className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <div className="px-4 py-3 bg-bg-surface border border-border rounded-xl rounded-tl-none flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 text-accent animate-spin" />
                  <span className="text-xs text-muted-foreground">Querying data...</span>
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>

      {/* Input */}
      <div className="px-6 pb-6 pt-3 border-t border-border shrink-0">
        {!isEmpty && (
          <div className="mb-2 flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {examples.slice(0, 4).map((p, i) => (
              <button
                key={i}
                className="shrink-0 text-2xs text-muted-foreground border border-border rounded-full px-3 py-1 hover:border-accent/50 hover:text-text-primary transition-colors whitespace-nowrap"
                onClick={() => handleSend(p)}
              >
                {p.length > 55 ? p.slice(0, 55) + "…" : p}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-3 bg-bg-surface border border-border rounded-xl p-3 focus-within:border-accent/50 transition-colors">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about sales, procurement, customers, forecasts..."
            className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-muted-foreground resize-none outline-none leading-relaxed min-h-[20px]"
            disabled={isPending}
          />
          <Button
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => handleSend()}
            disabled={!input.trim() || isPending}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        <p className="text-2xs text-muted-foreground mt-2 text-center">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  );
}
