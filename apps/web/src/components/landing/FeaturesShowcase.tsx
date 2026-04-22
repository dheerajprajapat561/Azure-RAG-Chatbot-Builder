"use client";

import { BarChart3, Bot, Brain, FileText, Globe, Shield, Sparkles, Workflow } from "lucide-react";
import { Card } from "@/components/ui/card";

interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
}

const features: Feature[] = [
  {
    icon: <Brain className="h-6 w-6" />,
    title: "Grounded retrieval pipeline",
    description: "Blend keyword search, vector search and prompt orchestration so the assistant answers from source material instead of guessing.",
    color: "from-cyan-400 to-sky-500",
  },
  {
    icon: <FileText className="h-6 w-6" />,
    title: "Document ingestion",
    description: "Handle PDFs, DOCX, text and markdown with OCR-ready ingestion paths and chunking logic built for long-form enterprise content.",
    color: "from-amber-300 to-orange-400",
  },
  {
    icon: <Workflow className="h-6 w-6" />,
    title: "Operational workflow",
    description: "From upload to answer generation, the app is structured around a flow you can extend with approvals, analytics, monitoring and sync jobs.",
    color: "from-emerald-400 to-teal-500",
  },
  {
    icon: <Bot className="h-6 w-6" />,
    title: "Demo-ready assistant UX",
    description: "Ship with an interface that supports guided prompts, feedback, transcript state, and a clear path to embedded customer-facing widgets.",
    color: "from-sky-500 to-indigo-500",
  },
  {
    icon: <Shield className="h-6 w-6" />,
    title: "Security-minded baseline",
    description: "Cosmos MongoDB, Redis and Azure services are wired so you can layer access control, tenant isolation, logs and observability without a rewrite.",
    color: "from-rose-500 to-orange-500",
  },
  {
    icon: <Globe className="h-6 w-6" />,
    title: "Deployment paths",
    description: "Run locally for demos, expose via API for internal tools, and evolve toward a branded widget without reworking the whole frontend.",
    color: "from-violet-500 to-fuchsia-500",
  },
];

export function FeaturesShowcase() {
  return (
    <section id="features" className="py-24">
      <div className="container mx-auto px-4">
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-1.5 text-sm font-medium text-cyan-200">
            <Sparkles className="h-4 w-4" />
            What makes this app production-shaped
          </div>
          <h2 className="font-display text-4xl font-bold tracking-tight text-foreground md:text-5xl">
            A UI and architecture that can move from
            <span className="gradient-text block">student project to customer-facing product.</span>
          </h2>
          <p className="mt-6 text-lg text-muted-foreground">
            The frontend now presents a cleaner narrative, while the backend integrations remain visible and actionable for real application work.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {features.map((feature, idx) => (
            <Card key={idx} className="group rounded-[1.75rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-7 shadow-xl shadow-black/10 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-400/20 hover:bg-muted dark:hover:bg-white/[0.06]">
              <div className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.color} text-slate-950 shadow-lg`}>
                <div className="text-slate-950">
                  {feature.icon}
                </div>
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground">{feature.title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{feature.description}</p>
            </Card>
          ))}
        </div>

        <div className="mt-16 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: <BarChart3 className="h-5 w-5 text-cyan-300" />,
              title: "Operational clarity",
              text: "Show stakeholders what the system is doing with clear stats, status tiles and a dashboard path.",
            },
            {
              icon: <FileText className="h-5 w-5 text-amber-300" />,
              title: "Document-first narrative",
              text: "Pages now explain ingestion, retrieval and trust signals instead of only listing generic SaaS copy.",
            },
            {
              icon: <Shield className="h-5 w-5 text-emerald-300" />,
              title: "Less demo fragility",
              text: "The demo chat is aligned to a real available backend endpoint so the polished UI is also usable.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6">
              <div className="mb-4">{item.icon}</div>
              <h3 className="font-display text-lg font-semibold text-foreground">{item.title}</h3>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center text-sm text-muted-foreground/80">
          Includes local demo mode, production-shaped UI, Azure-friendly backend wiring and a clearer application story.
        </div>
      </div>
    </section>
  );
}

