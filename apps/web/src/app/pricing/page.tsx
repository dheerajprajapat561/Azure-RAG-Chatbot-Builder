"use client";

import { Navigation } from "@/components/navigation/Navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, Building2, Check, Rocket, Zap } from "lucide-react";
import Link from "next/link";

const plans = [
  {
    name: "Student (Free)",
    description: "Perfect for learning and small projects",
    price: "$0",
    period: "forever",
    icon: <Zap className="h-6 w-6" />,
    color: "from-green-500 to-emerald-500",
    features: [
      "1 chatbot",
      "Up to 50 documents",
      "500 messages/month",
      "Azure Free Tier (AI Search, Doc Intelligence)",
      "Upstash Redis Free Tier",
      "Community support",
      "Basic analytics",
      "Embeddable widget",
    ],
    cta: "Start Free",
    popular: false,
  },
  {
    name: "Starter",
    description: "For small teams and startups",
    price: "$29",
    period: "/month",
    icon: <Rocket className="h-6 w-6" />,
    color: "from-blue-500 to-cyan-500",
    features: [
      "5 chatbots",
      "Up to 500 documents",
      "5,000 messages/month",
      "All Azure services included",
      "Email support",
      "Advanced analytics",
      "Custom branding",
      "API access",
      "Source citations",
      "Chat history",
    ],
    cta: "Get Started",
    popular: true,
  },
  {
    name: "Business",
    description: "For growing companies",
    price: "$99",
    period: "/month",
    icon: <Building2 className="h-6 w-6" />,
    color: "from-purple-500 to-pink-500",
    features: [
      "20 chatbots",
      "Unlimited documents",
      "50,000 messages/month",
      "Priority support",
      "Team collaboration",
      "SSO & SAML",
      "Advanced security",
      "Webhooks",
      "A/B testing",
      "Custom integrations",
      "SLA guarantee",
    ],
    cta: "Get Started",
    popular: false,
  },
  {
    name: "Enterprise",
    description: "For large organizations",
    price: "Custom",
    period: "",
    icon: <Building2 className="h-6 w-6" />,
    color: "from-orange-500 to-red-500",
    features: [
      "Unlimited chatbots",
      "Unlimited documents",
      "Unlimited messages",
      "Dedicated support",
      "Custom deployment",
      "On-premise option",
      "White-label",
      "Advanced compliance",
      "Custom AI models",
      "Training & consulting",
    ],
    cta: "Contact Sales",
    popular: false,
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen text-foreground">
      <Navigation />

      <div className="container mx-auto px-4 py-20">
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-1.5 text-sm font-medium text-cyan-200">
            💎 Simple, Transparent Pricing
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground md:text-6xl">
            Choose the Perfect Plan
            <span className="gradient-text block">
              for Your Business
            </span>
          </h1>
          <p className="text-xl text-muted-foreground">
            A cleaner pricing surface for demos, investor walkthroughs and product conversations.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {plans.map((plan, idx) => (
            <Card
              key={idx}
              className={`relative p-6 ${
                plan.popular
                  ? "scale-105 border-cyan-400/30 bg-cyan-400/[0.07] shadow-2xl shadow-cyan-500/10"
                  : "border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04]"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 px-4 py-1 text-xs font-bold text-slate-950">
                  MOST POPULAR
                </div>
              )}

              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${plan.color} text-slate-950`}>
                <div>
                  {plan.icon}
                </div>
              </div>

              <h3 className="font-display text-xl font-bold text-foreground">{plan.name}</h3>
              <p className="mb-4 mt-2 text-sm text-muted-foreground">{plan.description}</p>

              <div className="mb-6">
                <span className="font-display text-4xl font-bold text-foreground">{plan.price}</span>
                {plan.period && <span className="text-muted-foreground/80">{plan.period}</span>}
              </div>

              <Link href="/demo">
                <Button
                  className="w-full mb-6"
                  variant={plan.popular ? "default" : "outline"}
                  size="lg"
                >
                  {plan.cta}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>

              <div className="space-y-3">
                {plan.features.map((feature, fidx) => (
                  <div key={fidx} className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-muted-foreground">{feature}</span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>

        <Card className="mb-16 rounded-[2rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-8">
          <h2 className="font-display mb-6 text-center text-2xl font-bold text-foreground">Azure Student Account Cost Breakdown</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-6 text-center">
              <div className="text-3xl font-bold text-green-500 mb-2">FREE</div>
              <div className="mb-2 font-semibold text-foreground">Azure AI Search</div>
              <div className="text-sm text-muted-foreground">
                Free tier: 50 MB storage, 3 indexes, 10K documents
              </div>
            </div>
            <div className="rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-6 text-center">
              <div className="text-3xl font-bold text-green-500 mb-2">FREE</div>
              <div className="mb-2 font-semibold text-foreground">Document Intelligence</div>
              <div className="text-sm text-muted-foreground">
                F0 tier: 500 pages/month free
              </div>
            </div>
            <div className="rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-6 text-center">
              <div className="text-3xl font-bold text-blue-500 mb-2">~$5-15</div>
              <div className="mb-2 font-semibold text-foreground">Azure OpenAI (Pay-as-you-go)</div>
              <div className="text-sm text-muted-foreground">
                GPT-4o: $5/1M input tokens, $15/1M output tokens
              </div>
            </div>
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground/80">
            Total estimated cost: <span className="font-bold text-foreground">$5-20/month</span> for small-medium usage
          </p>
        </Card>

        <div className="max-w-3xl mx-auto">
          <h2 className="font-display mb-8 text-center text-3xl font-bold text-foreground">Frequently Asked Questions</h2>
          <div className="space-y-6">
            {[
              {
                q: "Can I really start for free?",
                a: "Yes! With an Azure Student account, you get free AI Search, Document Intelligence, and App Insights. You only pay for Azure OpenAI usage (pay-as-you-go).",
              },
              {
                q: "What happens after free tier limits?",
                a: "You can upgrade to a paid Azure tier or our Starter plan. We'll notify you before any charges.",
              },
              {
                q: "Can I cancel anytime?",
                a: "Absolutely. No contracts, no commitments. Cancel with one click.",
              },
              {
                q: "Do you offer refunds?",
                a: "Yes, we offer a 30-day money-back guarantee on all paid plans.",
              },
            ].map((faq, idx) => (
              <Card key={idx} className="rounded-[1.5rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6">
                <h3 className="mb-2 font-semibold text-foreground">{faq.q}</h3>
                <p className="text-sm text-muted-foreground">{faq.a}</p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

