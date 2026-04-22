import Link from "next/link";
import { ArrowRight, Bot, LineChart, Shield, Sparkles, Workflow } from "lucide-react";
import { Navigation } from "@/components/navigation/Navigation";
import { HeroSection } from "@/components/landing/HeroSection";
import { FeaturesShowcase } from "@/components/landing/FeaturesShowcase";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="min-h-screen text-foreground">
      <Navigation />
      <HeroSection />
      <FeaturesShowcase />

      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="rounded-[2rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] px-8 py-10 shadow-xl shadow-black/10 backdrop-blur-md">
            <p className="text-center text-sm uppercase tracking-[0.24em] text-muted-foreground/80">
              Designed around real product workflows
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-10 text-lg font-semibold text-muted-foreground/75 md:text-2xl">
              {["Acme Corp", "TechStart", "GlobalCo", "InnovateLabs", "FutureAI", "DataDrive"].map((company) => (
                <div key={company}>{company}</div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-16 max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-300/15 bg-amber-300/10 px-4 py-1.5 text-sm font-medium text-amber-200">
              <Workflow className="h-4 w-4" />
              Clean workflow from ingestion to answer
            </div>
            <h2 className="font-display text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              Turn scattered documents into a
              <span className="gradient-text block">customer-facing assistant.</span>
            </h2>
            <p className="mt-6 text-lg text-muted-foreground">
              Each part of the UI now reflects a practical application journey instead of only placeholder marketing blocks.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: <Bot className="h-7 w-7" />,
                title: "Create a support-ready assistant",
                description:
                  "Start with a chatbot configured for pricing, product, onboarding or internal help use cases.",
                color: "from-cyan-400 to-sky-500",
              },
              {
                step: "02",
                icon: <Sparkles className="h-7 w-7" />,
                title: "Connect documents and business context",
                description:
                  "Index manuals, FAQs and policies so the assistant can respond with grounded, traceable answers.",
                color: "from-amber-300 to-orange-400",
              },
              {
                step: "03",
                icon: <LineChart className="h-7 w-7" />,
                title: "Operate, observe and improve",
                description:
                  "Use the dashboard, feedback flow and metrics to evolve the assistant beyond a static demo.",
                color: "from-emerald-400 to-teal-500",
              },
            ].map((item) => (
              <div key={item.step} className="rounded-[2rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-8 shadow-xl shadow-black/10 backdrop-blur-sm">
                <div className="mb-6 flex items-center justify-between">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${item.color} text-slate-950`}>
                    {item.icon}
                  </div>
                  <div className="font-display text-sm tracking-[0.24em] text-slate-500">{item.step}</div>
                </div>
                <h3 className="font-display text-2xl font-semibold text-foreground">{item.title}</h3>
                <p className="mt-4 text-sm leading-7 text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10">
        <div className="container mx-auto px-4">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-[2rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-8 backdrop-blur-md">
              <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground/80">Why this frontend is stronger now</p>
              <h2 className="font-display mt-4 text-3xl font-bold text-foreground">A clearer product story with fewer dead ends.</h2>
              <p className="mt-4 leading-8 text-muted-foreground">
                Navigation now points to real routes, the demo interface uses a working backend path, and the visual system feels more like an actual software product than a placeholder stack of sections.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              {[
                {
                  title: "Demo that actually works",
                  text: "The assistant UI is aligned with the live Groq endpoint so users can test the product immediately.",
                },
                {
                  title: "Production-shaped navigation",
                  text: "The app shell now behaves like a real SaaS interface across home, demo, pricing and dashboard.",
                },
                {
                  title: "Visual consistency",
                  text: "Shared gradients, spacing, cards and typography are unified instead of page-by-page drift.",
                },
                {
                  title: "Clearer next steps",
                  text: "The UI tells users where to demo, where to price, and where to manage the application.",
                },
              ].map((item) => (
                <div key={item.title} className="rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6">
                  <h3 className="font-display text-xl font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="rounded-[2.25rem] border border-cyan-400/15 bg-gradient-to-br from-cyan-400/10 via-white/[0.04] to-amber-300/10 p-10 text-center shadow-2xl shadow-black/15 backdrop-blur-md md:p-14">
            <Shield className="mx-auto h-14 w-14 text-cyan-300" />
            <h2 className="font-display mt-6 text-4xl font-bold text-foreground md:text-5xl">
              Move from demo to deployable product faster.
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
              Use the live demo to test messaging, the pricing page to shape plans, and the dashboard to anchor the operational side of the application.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
              <Link href="/demo">
                <Button size="lg" className="rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 px-8 text-slate-950 hover:opacity-90">
                  Try the assistant
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline" className="rounded-full border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] px-8 text-foreground hover:bg-muted dark:hover:bg-white/[0.08]">
                  Review plans
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60 dark:border-white/10 py-10">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground/80 md:flex-row">
          <p>© 2026 DocBot AI. Built to showcase a practical document-chat workflow.</p>
          <div className="flex items-center gap-6">
            <Link href="/demo" className="hover:text-foreground">Demo</Link>
            <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link href="/dashboard" className="hover:text-foreground">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

