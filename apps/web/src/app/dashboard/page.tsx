"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Navigation } from "@/components/navigation/Navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import { AlertTriangle, ArrowRight, Bot, BrainCircuit, CheckCircle2, Clock, FileText, Layers, LoaderCircle, LockKeyhole, MessageSquare, Play, Plus, RefreshCw, Server, Sparkles, Trash2, UploadCloud, Zap } from "lucide-react";
import Link from "next/link";

type Workspace = {
  id: string;
  name: string;
  slug: string;
  documentCount: number;
  queryCount: number;
  storageUsedMB: number;
  plan: string;
};

type WorkspaceDocument = {
  id: string;
  originalName: string;
  status: string;
  sizeBytes: number;
  chunkCount: number;
  uploadedAt?: string;
  processedAt?: string;
  processingError?: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, token, user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [documents, setDocuments] = useState<WorkspaceDocument[]>([]);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [mlStatus, setMlStatus] = useState<{ indexed: boolean; totalChunks?: number; embeddingModel?: string } | null>(null);
  const [isRetraining, setIsRetraining] = useState(false);
  const [isDeletingModel, setIsDeletingModel] = useState(false);
  const [deletingWorkspaceId, setDeletingWorkspaceId] = useState<string | null>(null);
  const [mlHealthy, setMlHealthy] = useState<boolean | null>(null);
  const [queueStats, setQueueStats] = useState<{ pending: number; processing: number; delayed: number; failed: number; completed: number } | null>(null);
  const [systemHealth, setSystemHealth] = useState<any>(null);
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [isBatchUploading, setIsBatchUploading] = useState(false);
  const [isRetryingAll, setIsRetryingAll] = useState(false);
  const batchUploadInputRef = useRef<HTMLInputElement | null>(null);

  const selectedWorkspace = useMemo(
    () => workspaces.find((workspace) => workspace.id === selectedWorkspaceId) ?? null,
    [selectedWorkspaceId, workspaces]
  );

  const readyDocuments = documents.filter((document) => document.status === "ready");
  const processingDocuments = documents.filter((document) =>
    ["processing", "chunking", "embedding", "indexing", "uploading"].includes(document.status)
  );

  const apiHeaders = useMemo(
    () => ({ Authorization: `Bearer ${token}` }),
    [token]
  );

  useEffect(() => {
    if (!isAuthenticated || !token) {
      return;
    }

    let cancelled = false;

    const loadWorkspaces = async () => {
      try {
        const response = await fetch("/api/v1/companies/me", {
          headers: apiHeaders,
        });
        const payload = await response.json();

        if (!response.ok || !payload.success) {
          throw new Error(payload.error?.message || payload.error || "Failed to load chatbots");
        }

        if (!cancelled) {
          setWorkspaces(payload.data);
          setSelectedWorkspaceId((current) => current || payload.data[0]?.id || null);
        }
      } catch (error) {
        if (!cancelled) {
          toast({
            title: "Unable to load chatbots",
            description: error instanceof Error ? error.message : "Please refresh and try again.",
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
      }
    };

    void loadWorkspaces();

    return () => {
      cancelled = true;
    };
  }, [apiHeaders, isAuthenticated, token]);

  useEffect(() => {
    if (!selectedWorkspaceId) {
      setDocuments([]);
      return;
    }

    let cancelled = false;

    const loadDocuments = async () => {
      try {
        const response = await fetch(`/api/v1/documents/${selectedWorkspaceId}`);
        const payload = await response.json();

        if (!response.ok || !payload.success) {
          throw new Error(payload.error?.message || payload.error || "Failed to load documents");
        }

        if (!cancelled) {
          setDocuments(payload.data.items);
        }
      } catch (error) {
        if (!cancelled) {
          toast({
            title: "Unable to load documents",
            description: error instanceof Error ? error.message : "Please try again.",
            variant: "destructive",
          });
        }
      }
    };

    void loadDocuments();

    const interval = window.setInterval(() => {
      void loadDocuments();
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [selectedWorkspaceId]);

  // Fetch ML training status for the selected workspace
  useEffect(() => {
    if (!selectedWorkspaceId) {
      setMlStatus(null);
      return;
    }

    let cancelled = false;

    const loadMlStatus = async () => {
      try {
        const response = await fetch(`/api/v1/ml/${selectedWorkspaceId}/status`);
        const payload = await response.json();
        if (!cancelled && payload.success) {
          setMlStatus(payload.data);
        }
      } catch {
        // ML service may not be running — that's okay
      }
    };

    void loadMlStatus();
    const interval = window.setInterval(loadMlStatus, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [selectedWorkspaceId]);

  // Check ML service health once
  useEffect(() => {
    fetch("/api/v1/ml/health")
      .then((r) => r.json())
      .then((p) => setMlHealthy(p.success && p.data?.status === "ok"))
      .catch(() => setMlHealthy(false));
  }, []);

  // Poll system health & queue stats
  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const [healthRes, queueRes] = await Promise.all([
          fetch("/api/v1/automation/health").then((r) => r.json()).catch(() => null),
          fetch("/api/v1/automation/queue/stats").then((r) => r.json()).catch(() => null),
        ]);
        if (healthRes?.success) setSystemHealth(healthRes.data);
        if (queueRes?.success) setQueueStats(queueRes.data);
      } catch { /* non-critical */ }
    };

    void fetchHealth();
    const interval = window.setInterval(fetchHealth, 8000);
    return () => window.clearInterval(interval);
  }, []);

  const triggerRetrain = async () => {
    if (!selectedWorkspaceId) return;
    setIsRetraining(true);
    try {
      const response = await fetch(`/api/v1/ml/${selectedWorkspaceId}/retrain`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...apiHeaders },
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error("Retrain request failed");
      }
      toast({ title: "Retrain started", description: "The ML model is rebuilding the search index from all documents." });
    } catch (error) {
      toast({
        title: "Retrain failed",
        description: error instanceof Error ? error.message : "Please check if the ML service is running.",
        variant: "destructive",
      });
    } finally {
      setIsRetraining(false);
    }
  };

  const deleteAllModels = async () => {
    if (!selectedWorkspaceId) return;

    const confirmed = window.confirm(
      "Delete the trained ML model for this workspace? This removes the current FAISS index and search metadata until you retrain it."
    );

    if (!confirmed) {
      return;
    }

    setIsDeletingModel(true);
    try {
      const response = await fetch(`/api/v1/ml/${selectedWorkspaceId}/model`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || payload.error || "Delete model failed");
      }

      setMlStatus({ indexed: false });
      toast({
        title: "ML model deleted",
        description: payload.data?.message || "The workspace model has been removed.",
      });
    } catch (error) {
      toast({
        title: "Delete model failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeletingModel(false);
    }
  };

  const batchUpload = async (filesToUpload?: FileList | null) => {
    const files = filesToUpload ?? selectedFiles;
    if (!selectedWorkspaceId || !files || files.length === 0 || !user) return;

    setIsBatchUploading(true);
    setSelectedFiles(files);

    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append("files", files[i]);
      }
      formData.append("userId", user.id);

      const response = await fetch(`/api/v1/automation/${selectedWorkspaceId}/batch-upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error("Batch upload failed");

      setSelectedFiles(null);
      if (batchUploadInputRef.current) {
        batchUploadInputRef.current.value = "";
      }

      toast({
        title: `Batch upload complete`,
        description: `${payload.data.succeeded} of ${payload.data.total} files accepted for processing.`,
      });

      // Refresh docs
      const docRes = await fetch(`/api/v1/documents/${selectedWorkspaceId}`);
      const docPayload = await docRes.json();
      if (docPayload.success) setDocuments(docPayload.data.items);
    } catch (error) {
      toast({
        title: "Batch upload failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsBatchUploading(false);
    }
  };

  const handlePipelineFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) {
      setSelectedFiles(null);
      return;
    }

    void batchUpload(files);
  };

  const retryAllFailed = async () => {
    setIsRetryingAll(true);
    try {
      const response = await fetch("/api/v1/automation/auto-retry", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...apiHeaders },
      });
      const payload = await response.json();
      if (payload.success) {
        toast({
          title: "Auto-retry triggered",
          description: `${payload.data.queued} failed document(s) queued for retry.`,
        });
      }
    } catch {
      toast({ title: "Retry failed", variant: "destructive" });
    } finally {
      setIsRetryingAll(false);
    }
  };

  const retryDocument = async (documentId: string) => {
    try {
      const response = await fetch(`/api/v1/automation/retry/${documentId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...apiHeaders },
      });
      const payload = await response.json();
      if (payload.success) {
        setDocuments((prev) =>
          prev.map((d) => (d.id === documentId ? { ...d, status: "processing", processingError: undefined } : d))
        );
        toast({ title: "Retrying document" });
      }
    } catch {
      toast({ title: "Retry failed", variant: "destructive" });
    }
  };

  const createWorkspace = async () => {
    if (!workspaceName.trim() || !token) {
      return;
    }

    setIsCreatingWorkspace(true);

    try {
      const response = await fetch("/api/v1/companies", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...apiHeaders,
        },
        body: JSON.stringify({ name: workspaceName.trim() }),
      });
      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || payload.error || "Failed to create chatbot");
      }

      setWorkspaces((current) => [payload.data, ...current]);
      setSelectedWorkspaceId(payload.data.id);
      setWorkspaceName("");

      toast({
        title: "Chatbot created",
        description: `${payload.data.name} is ready for document uploads.`,
      });
    } catch (error) {
      toast({
        title: "Could not create chatbot",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCreatingWorkspace(false);
    }
  };

  const deleteWorkspace = async (workspaceId: string, workspaceName: string) => {
    const confirmed = window.confirm(
      `Delete bot workspace \"${workspaceName}\"? This removes its documents, chat history, and trained ML index.`
    );

    if (!confirmed) {
      return;
    }

    setDeletingWorkspaceId(workspaceId);

    try {
      const response = await fetch(`/api/v1/companies/${workspaceId}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || payload.error || "Failed to delete bot workspace");
      }

      setWorkspaces((current) => {
        const remaining = current.filter((workspace) => workspace.id !== workspaceId);

        setSelectedWorkspaceId((selected) => {
          if (selected !== workspaceId) {
            return selected;
          }

          return remaining[0]?.id || null;
        });

        return remaining;
      });

      if (selectedWorkspaceId === workspaceId) {
        setDocuments([]);
        setMlStatus(null);
      }

      toast({
        title: "Bot deleted",
        description: `${workspaceName} has been removed.`,
      });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeletingWorkspaceId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen text-foreground">
        <Navigation />
        <div className="container mx-auto flex min-h-[70vh] items-center justify-center px-4 py-12">
          <div className="rounded-[2rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] px-8 py-6 text-muted-foreground backdrop-blur-md">
            Loading your workspace...
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen text-foreground">
        <Navigation />
        <div className="container mx-auto flex min-h-[calc(100vh-88px)] items-center px-4 py-12">
          <div className="grid w-full gap-8 rounded-[2rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-8 backdrop-blur-md lg:grid-cols-[1.1fr_0.9fr] lg:p-10">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1 text-sm text-cyan-200">
                <LockKeyhole className="h-4 w-4" />
                Dashboard access requires sign in
              </div>
              <div>
                <h1 className="font-display text-4xl font-bold text-foreground lg:text-5xl">
                  Create an account to unlock the control center.
                </h1>
                <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
                  Sign in to manage documents, chatbot analytics, team access, and future production settings from one workspace.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={() => router.push("/auth")}
                  className="rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 hover:opacity-90"
                >
                  Sign in or create account
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <Link href="/demo">
                  <Button variant="outline" className="rounded-full border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] text-foreground hover:bg-muted dark:hover:bg-white/[0.08]">
                    Explore demo first
                  </Button>
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["Chatbot oversight", "Track active assistants, conversations, and response quality."],
                ["Usage visibility", "Watch document volume, cost profile, and query activity in one place."],
                ["Account-based access", "Tie the workspace to a real user session instead of anonymous browsing."],
                ["Future-ready", "Provides the base for teams, billing, and secure API actions."],
              ].map(([title, description]) => (
                <Card key={title} className="rounded-[1.5rem] border-border/60 dark:border-white/10 bg-slate-950/35 p-5">
                  <div className="text-sm font-semibold text-foreground">{title}</div>
                  <div className="mt-2 text-sm leading-6 text-muted-foreground/80">{description}</div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isBootstrapping) {
    return (
      <div className="min-h-screen text-foreground">
        <Navigation />
        <div className="container mx-auto flex min-h-[70vh] items-center justify-center px-4 py-12">
          <div className="rounded-[2rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] px-8 py-6 text-muted-foreground backdrop-blur-md">
            Loading your chatbot workspace...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-foreground">
      <Navigation />

      <div className="container mx-auto px-4 py-8">
        <div className="mb-10 flex flex-col gap-6 rounded-[2rem] border border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-8 backdrop-blur-md lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground/80">Control center</p>
            <h1 className="font-display mt-3 text-4xl font-bold text-foreground">Create, train, and test your chatbot after login.</h1>
            <p className="mt-4 max-w-2xl text-muted-foreground leading-8">
              Welcome back, {user?.name}. This dashboard now runs the real post-login workflow: create a bot workspace, upload documents, watch processing progress, and then ask questions against indexed content.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/demo">
              <Button variant="outline" className="rounded-full border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] text-foreground hover:bg-muted dark:hover:bg-white/[0.08]">
                Open demo
              </Button>
            </Link>
            <Button
              className="rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 hover:opacity-90"
              onClick={() => document.getElementById("create-chatbot")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              <Plus className="mr-2 h-4 w-4" />
              New chatbot
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4 mb-8">
          <StatsCard
            icon={<Bot className="h-5 w-5" />}
            label="Chatbots"
            value={workspaces.length.toString()}
            color="from-blue-500 to-cyan-500"
          />
          <StatsCard
            icon={<FileText className="h-5 w-5" />}
            label="Documents Indexed"
            value={readyDocuments.length.toString()}
            color="from-purple-500 to-pink-500"
          />
          <StatsCard
            icon={<LoaderCircle className="h-5 w-5" />}
            label="Processing"
            value={processingDocuments.length.toString()}
            trend={processingDocuments.length > 0 ? "In progress" : "Up to date"}
            color="from-green-500 to-emerald-500"
          />
          <StatsCard
            icon={<BrainCircuit className="h-5 w-5" />}
            label="Selected Bot"
            value={selectedWorkspace ? "1" : "0"}
            trend={selectedWorkspace?.name || "Create one"}
            color="from-orange-500 to-red-500"
          />
        </div>

        <div className="grid gap-8 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-6">
            <Card id="create-chatbot" className="rounded-[2rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-cyan-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    Step 1
                  </div>
                  <h2 className="font-display mt-4 text-2xl font-semibold text-foreground">Create a bot workspace</h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    Each chatbot workspace stores its own documents, settings, and conversations.
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300">
                  <Bot className="h-6 w-6" />
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <input
                  value={workspaceName}
                  onChange={(event) => setWorkspaceName(event.target.value)}
                  placeholder="Customer Support Bot"
                  className="h-12 w-full rounded-full border border-border/60 dark:border-white/10 bg-slate-950/70 px-5 text-sm text-foreground placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
                <Button
                  onClick={() => void createWorkspace()}
                  disabled={isCreatingWorkspace || !workspaceName.trim()}
                  className="h-12 rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 px-6 text-slate-950 hover:opacity-90"
                >
                  {isCreatingWorkspace ? "Creating..." : "Create bot"}
                </Button>
              </div>

              {workspaces.length > 0 && (
                <div className="mt-6 grid gap-3">
                  {workspaces.map((workspace) => {
                    const active = workspace.id === selectedWorkspaceId;
                    const isDeletingThisWorkspace = deletingWorkspaceId === workspace.id;

                    return (
                      <div
                        key={workspace.id}
                        className={`rounded-[1.5rem] border p-4 text-left transition ${
                          active
                            ? "border-cyan-400/30 bg-cyan-400/10"
                            : "border-border/60 dark:border-white/10 bg-slate-950/35 hover:bg-slate-950/50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedWorkspaceId(workspace.id)}
                            className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
                          >
                            <div>
                              <div className="font-semibold text-foreground">{workspace.name}</div>
                              <div className="mt-1 text-sm text-muted-foreground/80">
                                {workspace.documentCount} docs • {workspace.queryCount} queries • {workspace.storageUsedMB.toFixed(1)} MB
                              </div>
                            </div>
                            <span className="rounded-full border border-border/60 dark:border-white/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                              {workspace.plan}
                            </span>
                          </button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => void deleteWorkspace(workspace.id, workspace.name)}
                            disabled={isDeletingThisWorkspace}
                            className="rounded-full px-3"
                          >
                            {isDeletingThisWorkspace ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="rounded-[2rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Step 2
                  </div>
                  <h2 className="font-display mt-4 text-2xl font-semibold text-foreground">Document processing status</h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    Watch the backend move each file through processing and indexing before using it in the chatbot.
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300">
                  <Clock className="h-6 w-6" />
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {documents.length === 0 ? (
                  <div className="rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-5">
                    <div className="text-sm text-muted-foreground/80">
                      No documents uploaded yet for this chatbot.
                    </div>
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-sm text-muted-foreground/70">
                        Upload files to start document processing and indexing for this bot.
                      </div>
                      <Button
                        type="button"
                        onClick={() => batchUploadInputRef.current?.click()}
                        disabled={!selectedWorkspaceId || isBatchUploading}
                        className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:opacity-90"
                      >
                        {isBatchUploading ? (
                          <>
                            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                            Opening uploader...
                          </>
                        ) : (
                          <>
                            <UploadCloud className="mr-2 h-4 w-4" />
                            Upload documents
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  documents.map((document) => (
                    <div key={document.id} className="rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="font-medium text-foreground">{document.originalName}</div>
                          <div className="mt-1 text-sm text-muted-foreground/80">
                            {(document.sizeBytes / 1024 / 1024).toFixed(2)} MB • {document.chunkCount} chunks
                          </div>
                          {document.processingError ? (
                            <div className="mt-2 text-sm text-rose-300">{document.processingError}</div>
                          ) : null}
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] ${
                          document.status === "ready"
                            ? "bg-emerald-400/10 text-emerald-300"
                            : document.status === "error"
                              ? "bg-rose-400/10 text-rose-300"
                              : "bg-amber-300/10 text-amber-200"
                        }`}>
                          {document.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* ML Training Status Card */}
            <Card className="rounded-[2rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-violet-200">
                    <Zap className="h-3.5 w-3.5" />
                    ML Training
                  </div>
                  <h2 className="font-display mt-4 text-2xl font-semibold text-foreground">Model training status</h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    The ML service automatically trains a FAISS search index when documents are uploaded. You can also retrain manually.
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-400/10 text-violet-300">
                  <BrainCircuit className="h-6 w-6" />
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[1.25rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-4">
                    <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground/70">Service</div>
                    <div className={`mt-1 text-sm font-semibold ${mlHealthy === true ? "text-emerald-300" : mlHealthy === false ? "text-rose-300" : "text-muted-foreground"}`}>
                      {mlHealthy === null ? "Checking..." : mlHealthy ? "Online" : "Offline"}
                    </div>
                  </div>
                  <div className="rounded-[1.25rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-4">
                    <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground/70">Index</div>
                    <div className="mt-1 text-sm font-semibold text-foreground">
                      {mlStatus?.indexed ? `${mlStatus.totalChunks ?? 0} chunks indexed` : "Not trained yet"}
                    </div>
                  </div>
                </div>
                {mlStatus?.embeddingModel && (
                  <div className="rounded-[1.25rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-4">
                    <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground/70">Embedding model</div>
                    <div className="mt-1 text-sm font-medium text-foreground font-mono">{mlStatus.embeddingModel}</div>
                  </div>
                )}
                <Button
                  onClick={() => void triggerRetrain()}
                  disabled={!selectedWorkspaceId || isRetraining || readyDocuments.length === 0}
                  className="w-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500 text-white hover:opacity-90"
                >
                  {isRetraining ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Retraining...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Retrain ML index
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => void deleteAllModels()}
                  disabled={!selectedWorkspaceId || isDeletingModel || !mlStatus?.indexed}
                  variant="destructive"
                  className="w-full rounded-full"
                >
                  {isDeletingModel ? (
                    <>
                      <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                      Deleting model...
                    </>
                  ) : (
                    <>
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete all model
                    </>
                  )}
                </Button>
              </div>
            </Card>

            {/* Automation Panel */}
            <Card className="rounded-[2rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-amber-200">
                    <Layers className="h-3.5 w-3.5" />
                    Automation
                  </div>
                  <h2 className="font-display mt-4 text-2xl font-semibold text-foreground">Pipeline automation</h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    Upload through this pipeline only. Selecting one or more files starts automation immediately, then the queue, ML training, and health panels track progress.
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300">
                  <Server className="h-6 w-6" />
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {/* Queue Stats */}
                {queueStats && (
                  <div>
                    <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground/70 mb-2">Job Queue</div>
                    <div className="grid gap-2 grid-cols-3 sm:grid-cols-5">
                      {([
                        ["Pending", queueStats.pending, "text-blue-300"],
                        ["Active", queueStats.processing, "text-cyan-300"],
                        ["Delayed", queueStats.delayed, "text-yellow-300"],
                        ["Failed", queueStats.failed, "text-rose-300"],
                        ["Done", queueStats.completed, "text-emerald-300"],
                      ] as [string, number, string][]).map(([label, count, color]) => (
                        <div key={label} className="rounded-xl border border-border/60 dark:border-white/10 bg-slate-950/35 p-3 text-center">
                          <div className="text-[10px] uppercase tracking-widest text-muted-foreground/60">{label}</div>
                          <div className={`mt-0.5 text-lg font-bold ${color}`}>{count}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* System Health */}
                {systemHealth && (
                  <div className="rounded-[1.25rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-4">
                    <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground/70 mb-2">System Health</div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${systemHealth.api ? "bg-emerald-400" : "bg-rose-400"}`} />
                        API
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${systemHealth.ml?.healthy ? "bg-emerald-400" : "bg-rose-400"}`} />
                        ML
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${systemHealth.scheduler?.running ? "bg-emerald-400" : "bg-rose-400"}`} />
                        Scheduler
                      </span>
                      <span className="text-muted-foreground/50 ml-auto text-xs">
                        Uptime: {systemHealth.uptime ? `${Math.floor(systemHealth.uptime / 60)}m` : "—"}
                      </span>
                    </div>
                  </div>
                )}

                {/* Batch Upload */}
                <div className="rounded-[1.25rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground/70 mb-2">Pipeline Upload</div>
                  <label className="sr-only" htmlFor="batch-upload-input">Select files for pipeline upload</label>
                  <input
                    ref={batchUploadInputRef}
                    id="batch-upload-input"
                    type="file"
                    multiple
                    title="Select files for pipeline upload"
                    accept=".pdf,.doc,.docx,.txt,.md,.xlsx,.xls,.pptx,.ppt,.csv,.tsv,.json,.html,.htm,.rtf,.png,.jpg,.jpeg,.tiff,.webp,.bmp"
                    onChange={handlePipelineFilesSelected}
                    className="block w-full text-sm text-muted-foreground file:mr-4 file:rounded-full file:border-0 file:bg-amber-400/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-amber-200 hover:file:bg-amber-400/20"
                    disabled={!selectedWorkspaceId || isBatchUploading}
                  />
                  <div className="mt-3 text-sm text-muted-foreground/80">
                    {isBatchUploading && selectedFiles
                      ? `Pipeline is uploading ${selectedFiles.length} file(s)...`
                      : selectedFiles && selectedFiles.length > 0
                        ? `${selectedFiles.length} file(s) queued for automation.`
                        : "Choose files here and the automation pipeline will start immediately for the selected workspace."}
                  </div>
                  {isBatchUploading && selectedFiles ? (
                    <div className="mt-3 inline-flex items-center rounded-full bg-amber-500/15 px-4 py-2 text-sm font-medium text-amber-200">
                      <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                      Processing {selectedFiles.length} file(s)
                    </div>
                  ) : null}
                </div>

                {/* Failed Documents Retry */}
                {documents.some((d) => d.status === "failed") && (
                  <div className="rounded-[1.25rem] border border-rose-400/20 bg-rose-400/5 p-4">
                    <div className="flex items-center gap-2 text-sm text-rose-300 mb-2">
                      <AlertTriangle className="h-4 w-4" />
                      {documents.filter((d) => d.status === "failed").length} failed document(s)
                    </div>
                    <div className="space-y-1.5 mb-3 max-h-32 overflow-y-auto">
                      {documents.filter((d) => d.status === "failed").map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground truncate max-w-[60%]">{doc.originalName}</span>
                          <button
                            onClick={() => void retryDocument(doc.id)}
                            className="text-amber-300 hover:text-amber-200 underline underline-offset-2"
                          >
                            Retry
                          </button>
                        </div>
                      ))}
                    </div>
                    <Button
                      onClick={() => void retryAllFailed()}
                      disabled={isRetryingAll}
                      variant="outline"
                      className="w-full rounded-full border-rose-400/30 text-rose-200 hover:bg-rose-400/10"
                    >
                      {isRetryingAll ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Retrying all...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4" />
                          Retry all failed
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="rounded-[2rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-cyan-200">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Step 4
                  </div>
                  <h2 className="font-display mt-4 text-2xl font-semibold text-foreground">Chat with your indexed documents</h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    Once at least one file reaches <span className="font-medium text-foreground">ready</span>, the chatbot can answer using retrieval and return source citations.
                  </p>
                </div>
              </div>

              {!selectedWorkspace ? (
                <div className="mt-6 rounded-[1.5rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-5 text-sm text-muted-foreground/80">
                  Create or select a chatbot workspace first.
                </div>
              ) : (
                <ChatInterface
                  companyId={selectedWorkspace.id}
                  userId={user?.id}
                  authToken={token}
                  mode="rag"
                  height="760px"
                  title="Document chat"
                  subtitle={readyDocuments.length > 0 ? "Grounded answers with citations" : "Upload and finish processing a document to start chatting"}
                  initialAssistantMessage={
                    readyDocuments.length > 0
                      ? `Your documents are ready. I can answer questions using ${readyDocuments.length} indexed document${readyDocuments.length === 1 ? "" : "s"} and include citations when relevant.`
                      : "Upload at least one document and wait for processing to finish. Then ask questions here and I will answer from your indexed content."
                  }
                  suggestions={
                    readyDocuments.length > 0
                      ? [
                          "Summarize the key points in my uploaded document.",
                          "What are the main policies or facts in the indexed content?",
                          "Give me a concise overview with citations.",
                          "Which sections of the document are most relevant to onboarding?",
                        ]
                      : [
                          "What happens after I upload a document?",
                          "How do I know when indexing is complete?",
                          "What file types can I upload here?",
                          "When will the chatbot start using my documents?",
                        ]
                  }
                  placeholder={
                    readyDocuments.length > 0
                      ? "Ask something about your uploaded documents..."
                      : "Upload and process a document first, or ask about the workflow..."
                  }
                />
              )}
            </Card>

            <Card className="rounded-[2rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6">
              <h2 className="font-display text-xl font-semibold text-foreground">How the flow works now</h2>
              <div className="mt-4 space-y-3">
                {[
                  "1. Sign in and create a chatbot workspace tied to your user account.",
                  "2. Upload a document and let the backend process, chunk, embed, and index it.",
                  "3. Watch status updates until the document is ready.",
                  "4. Ask the chatbot questions and receive grounded responses with sources when available.",
                ].map((item) => (
                  <div key={item} className="rounded-[1.25rem] border border-border/60 dark:border-white/10 bg-slate-950/35 p-4 text-sm leading-7 text-muted-foreground">
                    {item}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatsCard({ icon, label, value, trend, color }: { 
  icon: React.ReactNode; 
  label: string; 
  value: string; 
  trend?: string;
  color: string;
}) {
  return (
    <Card className="rounded-[1.75rem] border-border/60 dark:border-white/10 bg-background/70 dark:bg-white/[0.04] p-6 shadow-xl shadow-black/10 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-slate-950`}>
          <div>
            {icon}
          </div>
        </div>
        {trend && (
          <span className="text-xs font-medium text-green-500">{trend}</span>
        )}
      </div>
      <div className="mb-1 text-3xl font-bold text-foreground">{value}</div>
      <div className="text-sm text-muted-foreground/80">{label}</div>
    </Card>
  );
}

