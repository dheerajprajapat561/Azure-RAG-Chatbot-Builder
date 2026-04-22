"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, Bot, CheckCircle2, Database, Shield, Sparkles, Zap } from "lucide-react";
import { useState, useEffect } from "react";

export function HeroSection() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section className="relative overflow-hidden py-20 md:py-28">
      <div className="absolute inset-0 hero-mesh opacity-25" />
      <div className="absolute -left-28 top-20 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="absolute -right-20 top-10 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl" />

      <div className="container relative mx-auto px-4">
        <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className={`mb-8 transition-all duration-1000 ${mounted ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'}`}>
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-200">
                <Sparkles className="h-4 w-4 animate-pulse" />
                Production-ready AI support stack for internal knowledge and customer help desks
              </div>
            </div>

            <h1 className={`font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-foreground transition-all duration-1000 delay-100 md:text-7xl ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
              Ship an enterprise AI assistant that actually feels
              <span className="gradient-text block pt-3">ready for customers.</span>
            </h1>

            <p className={`mt-8 max-w-2xl text-lg leading-8 text-muted-foreground transition-all duration-1000 delay-200 md:text-xl ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
              Connect documents, knowledge bases, policies and product guides into a fast chatbot experience with source-backed answers, analytics and operational controls.
            </p>

            <div className={`mt-8 flex flex-wrap gap-3 transition-all duration-1000 delay-300 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
              {[
                "Fast Groq responses",
                "Azure Search retrieval",
                "Cosmos MongoDB persistence",
                "Reusable embeddable UI",
              ].map((feature) => (
                <div key={feature} className="rounded-full border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] px-4 py-2 text-sm text-muted-foreground">
                  {feature}
                </div>
              ))}
            </div>

            <div className={`mt-10 flex flex-col gap-4 sm:flex-row transition-all duration-1000 delay-400 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
              <Link href="/demo">
                <Button size="lg" className="h-13 rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 px-8 text-base font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 hover:opacity-90">
                  Open Live Demo
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button size="lg" variant="outline" className="h-13 rounded-full border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] px-8 text-base text-foreground hover:bg-muted dark:hover:bg-white/[0.07]">
                  View Dashboard
                </Button>
              </Link>
            </div>

            <div className={`mt-10 grid gap-4 text-sm text-muted-foreground sm:grid-cols-3 transition-all duration-1000 delay-500 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Ready for support, sales and internal ops
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Real citations and feedback loop
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Built to run locally and scale later
              </div>
            </div>
          </div>

          <div className={`transition-all duration-1000 delay-200 ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}>
            <div className="soft-card relative overflow-hidden rounded-[2rem] p-6">
              <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-r from-cyan-400/15 via-transparent to-amber-300/10" />
              <div className="relative rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-slate-950/70 p-5">
                <div className="flex items-center justify-between border-b border-border/60 dark:border-white/10 pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground/80">Operations console</p>
                    <h3 className="mt-2 font-display text-2xl font-bold text-foreground">Customer support copilot</h3>
                  </div>
                  <div className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                    healthy
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-border/60 dark:border-white/10 bg-background/65 dark:bg-white/[0.03] p-4">
                    <div className="flex items-center gap-3 text-muted-foreground">
                      <Bot className="h-5 w-5 text-cyan-300" />
                      <span className="font-medium">Live chat accuracy</span>
                    </div>
                    <div className="mt-4 text-4xl font-bold text-foreground">97.8%</div>
                    <p className="mt-2 text-sm text-muted-foreground/80">Grounded answers with citations from indexed docs</p>
                  </div>

                  <div className="rounded-2xl border border-border/60 dark:border-white/10 bg-background/65 dark:bg-white/[0.03] p-4">
                    <div className="flex items-center gap-3 text-muted-foreground">
                      <Zap className="h-5 w-5 text-amber-300" />
                      <span className="font-medium">Median latency</span>
                    </div>
                    <div className="mt-4 text-4xl font-bold text-foreground">1.3s</div>
                    <p className="mt-2 text-sm text-muted-foreground/80">Fast enough for product demos and live support</p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {[
                    { icon: Database, label: "Knowledge ingestion", value: "Azure Blob + Search indexing" },
                    { icon: Shield, label: "Persistence", value: "Cosmos MongoDB + Upstash Redis" },
                    { icon: Sparkles, label: "Assistant", value: "Groq demo mode and RAG-ready API" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between rounded-2xl border border-border/60 dark:border-white/10 bg-background/65 dark:bg-white/[0.03] px-4 py-3">
                      <div className="flex items-center gap-3 text-muted-foreground">
                        <item.icon className="h-4 w-4 text-cyan-300" />
                        <span className="text-sm font-medium">{item.label}</span>
                      </div>
                      <span className="text-sm text-muted-foreground/80">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

