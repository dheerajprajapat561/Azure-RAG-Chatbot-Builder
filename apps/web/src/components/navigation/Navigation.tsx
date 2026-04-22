"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Bot, LogOut, Menu, Sparkles, UserRound, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Navigation() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, user, signOut } = useAuth();

  const navigationItems = [
    { href: "/", label: "Home" },
    { href: "/demo", label: "Live Demo" },
    { href: "/pricing", label: "Pricing" },
    { href: "/dashboard", label: "Dashboard" },
    { href: "/#features", label: "Features" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 dark:border-white/10 bg-slate-950/75 backdrop-blur-2xl">
      <div className="border-b border-border/40 dark:border-white/5 bg-background/65 dark:bg-white/[0.03]">
        <div className="container mx-auto flex items-center justify-center gap-2 px-4 py-2 text-center text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
          Production-ready document chatbot starter with Groq, Azure Search, Blob and Cosmos MongoDB.
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between py-4">
          <Link href="/" className="flex items-center gap-3 transition-opacity hover:opacity-85">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-cyan-400 via-sky-400 to-amber-300 p-[1px] shadow-lg shadow-cyan-500/20">
              <div className="flex h-full w-full items-center justify-center rounded-2xl bg-slate-950">
                <Bot className="h-5 w-5 text-cyan-300" />
              </div>
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-foreground">
                DocBot AI
              </span>
              <div className="-mt-0.5 text-[11px] text-muted-foreground/80">Enterprise Chatbots</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 lg:flex">
            {navigationItems.map((item) => {
              const isActive = item.href === "/#features"
                ? pathname === "/"
                : pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-muted dark:bg-white/10 text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <ThemeToggle className="rounded-full text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground" />
            {isAuthenticated && user ? (
              <>
                <div className="flex items-center gap-3 rounded-full border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] px-3 py-2 text-sm text-muted-foreground">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-400/15 text-cyan-300">
                    <UserRound className="h-4 w-4" />
                  </div>
                  <div className="leading-tight">
                    <div className="font-medium text-foreground">{user.name}</div>
                    <div className="text-xs text-muted-foreground/80">{user.email}</div>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground" onClick={signOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link href="/auth">
                  <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground">
                    Sign in
                  </Button>
                </Link>
                <Link href="/auth">
                  <Button size="sm" className="rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 shadow-lg shadow-cyan-500/20 hover:opacity-90">
                    Create account
                  </Button>
                </Link>
              </>
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:bg-muted/60 dark:hover:bg-white/5 hover:text-foreground lg:hidden"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-border/60 dark:border-white/10 py-4 lg:hidden">
            {navigationItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-2xl border border-border/60 dark:border-white/10 bg-background/65 dark:bg-white/[0.03] px-4 py-3 text-sm text-muted-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <ThemeToggle className="col-span-2 h-10 w-full rounded-full border border-border/60 text-muted-foreground hover:bg-muted/60 dark:border-white/10 dark:hover:bg-white/5 hover:text-foreground" />
              {isAuthenticated ? (
                <>
                  <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full rounded-full border-border/60 dark:border-white/10 bg-muted/60 dark:bg-white/5 text-foreground hover:bg-muted dark:hover:bg-white/10">
                      Dashboard
                    </Button>
                  </Link>
                  <Button
                    className="w-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 hover:opacity-90"
                    onClick={() => {
                      signOut();
                      setMobileMenuOpen(false);
                    }}
                  >
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/auth" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full rounded-full border-border/60 dark:border-white/10 bg-muted/60 dark:bg-white/5 text-foreground hover:bg-muted dark:hover:bg-white/10">
                      Sign in
                    </Button>
                  </Link>
                  <Link href="/auth" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 hover:opacity-90">
                      Sign up
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

