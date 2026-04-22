"use client";

import { Navigation } from "@/components/navigation/Navigation";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { Card } from "@/components/ui/card";
import { Bot, CheckCircle2, Clock3, FileText, Shield, Sparkles, Zap } from "lucide-react";

export default function DemoPage() {
  return (
    <div className="min-h-screen text-foreground">
      <Navigation />

      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="mx-auto mb-12 max-w-4xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-1.5 text-sm font-medium text-cyan-200">
            <Sparkles className="h-4 w-4" />
            Interactive assistant experience
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground md:text-6xl">
            A polished demo that looks and behaves
            <span className="gradient-text block">like a real product workflow.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
            This demo page now uses the live Groq-backed API route so the chat experience remains usable while the rest of the retrieval stack continues evolving.
          </p>
        </div>

        <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { icon: <Zap className="h-5 w-5 text-cyan-300" />, label: "Response speed", value: "~1-2s" },
                { icon: <Shield className="h-5 w-5 text-emerald-300" />, label: "Demo mode", value: "Live backend" },
                { icon: <Clock3 className="h-5 w-5 text-amber-300" />, label: "Conversation style", value: "Focused + concise" },
              ].map((item) => (
                <Card key={item.label} className="rounded-[1.5rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-5 backdrop-blur-sm">
                  <div>{item.icon}</div>
                  <div className="mt-4 text-sm text-muted-foreground/80">{item.label}</div>
                  <div className="mt-1 font-display text-2xl font-semibold text-foreground">{item.value}</div>
                </Card>
              ))}
            </div>

            <ChatInterface 
              companyId="demo-company"
              conversationId="demo-conversation"
              height="820px"
              mode="demo"
            />
          </div>

          <div className="space-y-6">
            <Card className="rounded-[1.75rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-7 backdrop-blur-sm">
              <h3 className="font-display text-2xl font-semibold text-foreground">What this demo proves</h3>
              <div className="mt-5 space-y-4 text-sm text-muted-foreground">
                {[
                  "The UI can present a credible assistant workflow to users and stakeholders.",
                  "Your frontend is now aligned to a real API route instead of a broken placeholder endpoint.",
                  "The interaction model supports suggestions, transcript state, copy and feedback controls.",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3 rounded-2xl border border-border/60 dark:border-white/10 bg-slate-950/45 p-4">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-300" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="rounded-[1.75rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-7 backdrop-blur-sm">
              <h3 className="font-display flex items-center gap-2 text-2xl font-semibold text-foreground">
                <Bot className="h-5 w-5 text-cyan-300" />
                Prompt ideas
              </h3>
              <div className="mt-5 space-y-3 text-sm">
                {[
                  "What kind of teams would use this product first?",
                  "Explain how document retrieval works here.",
                  "What would a production rollout look like?",
                  "Summarize the pricing and dashboard story.",
                ].map((question) => (
                  <div key={question} className="rounded-2xl border border-border/60 dark:border-white/10 bg-slate-950/45 p-4 text-muted-foreground">
                    {question}
                  </div>
                ))}
              </div>
            </Card>

            <Card className="rounded-[1.75rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-7 backdrop-blur-sm">
              <h3 className="font-display flex items-center gap-2 text-2xl font-semibold text-foreground">
                <FileText className="h-5 w-5 text-amber-300" />
                Next production upgrades
              </h3>
              <div className="mt-5 space-y-4 text-sm text-muted-foreground">
                <div className="rounded-2xl border border-border/60 dark:border-white/10 bg-slate-950/45 p-4">Connect this UI to RAG mode after indexed demo documents are available.</div>
                <div className="rounded-2xl border border-border/60 dark:border-white/10 bg-slate-950/45 p-4">Add streaming token updates using the existing backend SSE route.</div>
                <div className="rounded-2xl border border-border/60 dark:border-white/10 bg-slate-950/45 p-4">Persist conversations per user and surface them in the dashboard.</div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

