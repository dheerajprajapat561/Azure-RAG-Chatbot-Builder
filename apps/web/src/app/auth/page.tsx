"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Navigation } from "@/components/navigation/Navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";

type Mode = "signin" | "signup";

export default function AuthPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { isAuthenticated, isLoading, signIn, signUp, user } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      if (mode === "signup") {
        await signUp(formData);
        toast({
          title: "Account created",
          description: "Your workspace is ready.",
        });
      } else {
        await signIn({ email: formData.email, password: formData.password });
        toast({
          title: "Signed in",
          description: "Welcome back to Document Bot.",
        });
      }

      router.push("/dashboard");
    } catch (error) {
      toast({
        title: mode === "signup" ? "Sign up failed" : "Sign in failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen text-foreground">
      <Navigation />

      <main className="container mx-auto grid min-h-[calc(100vh-88px)] gap-8 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <section className="space-y-8 rounded-[2rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-8 backdrop-blur-md lg:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1 text-sm text-cyan-200">
            <LockKeyhole className="h-4 w-4" />
            Secure workspace access
          </div>

          <div className="space-y-4">
            <h1 className="font-display text-4xl font-bold tracking-tight text-foreground lg:text-6xl">
              Sign in to manage your AI workspace.
            </h1>
            <p className="max-w-2xl text-base leading-8 text-muted-foreground lg:text-lg">
              Create an account to manage chatbots, team members, documents, and dashboard controls from one place.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Private workspace", "Your dashboard session stays tied to your account."],
              ["Fast onboarding", "New accounts go from sign-up to dashboard in one step."],
              ["Production flow", "Designed to fit the upgraded app shell and future team features."],
            ].map(([title, description]) => (
              <div key={title} className="rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-4">
                <div className="text-sm font-semibold text-foreground">{title}</div>
                <div className="mt-2 text-sm leading-6 text-muted-foreground/80">{description}</div>
              </div>
            ))}
          </div>

          {isAuthenticated && user ? (
            <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-400/10 p-5 text-sm text-emerald-100">
              Signed in as <span className="font-semibold">{user.email}</span>. Continue to your dashboard.
              <div className="mt-4">
                <Button
                  onClick={() => router.push("/dashboard")}
                  className="rounded-full bg-white text-slate-950 hover:bg-slate-100"
                >
                  Open dashboard
                </Button>
              </div>
            </div>
          ) : null}
        </section>

        <Card className="overflow-hidden rounded-[2rem] border-border/60 dark:border-white/10 bg-slate-950/55 shadow-2xl shadow-black/20">
          <CardHeader className="pb-4">
            <div className="inline-flex rounded-full border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => setMode("signin")}
                className={mode === "signin" ? "rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-950" : "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground"}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => setMode("signup")}
                className={mode === "signup" ? "rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-950" : "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground"}
              >
                Sign up
              </button>
            </div>
            <CardTitle className="font-display pt-4 text-3xl text-foreground">
              {mode === "signup" ? "Create your account" : "Welcome back"}
            </CardTitle>
            <CardDescription className="text-muted-foreground/80">
              {mode === "signup"
                ? "Use your email to create a workspace owner account."
                : "Sign in with your email and password to access the dashboard."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              {mode === "signup" ? (
                <label className="block space-y-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-2"><UserRound className="h-4 w-4" /> Full name</span>
                  <Input
                    required
                    value={formData.name}
                    onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
                    placeholder="Aisha Morgan"
                    className="h-12 rounded-2xl border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] text-foreground placeholder:text-slate-500"
                  />
                </label>
              ) : null}

              <label className="block space-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2"><Mail className="h-4 w-4" /> Email address</span>
                <Input
                  required
                  type="email"
                  value={formData.email}
                  onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))}
                  placeholder="you@company.com"
                  className="h-12 rounded-2xl border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] text-foreground placeholder:text-slate-500"
                />
              </label>

              <label className="block space-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2"><LockKeyhole className="h-4 w-4" /> Password</span>
                <Input
                  required
                  type="password"
                  minLength={8}
                  value={formData.password}
                  onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))}
                  placeholder={mode === "signup" ? "Use at least 8 characters" : "Enter your password"}
                  className="h-12 rounded-2xl border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] text-foreground placeholder:text-slate-500"
                />
              </label>

              <Button
                type="submit"
                disabled={submitting || isLoading}
                className="h-12 w-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 text-base font-semibold text-slate-950 hover:opacity-90"
              >
                {submitting ? "Working..." : mode === "signup" ? "Create account" : "Sign in"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            <div className="mt-6 text-sm text-muted-foreground/80">
              {mode === "signup" ? "Already have an account?" : "Need an account?"}{" "}
              <button
                type="button"
                onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
                className="font-medium text-cyan-300 transition-colors hover:text-cyan-200"
              >
                {mode === "signup" ? "Sign in" : "Create one"}
              </button>
            </div>

            <div className="mt-8 rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-background/65 dark:bg-white/[0.03] p-4 text-sm leading-6 text-muted-foreground/80">
              This auth flow stores a session token in your browser and uses the app API under <span className="font-medium text-muted-foreground">/api/v1/auth</span>.
            </div>

            <div className="mt-4 text-sm text-slate-500">
              Prefer to explore first? <Link href="/demo" className="text-muted-foreground hover:text-foreground">Open the live demo</Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
