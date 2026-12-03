import { useState } from "react";
import { FolderGit2, Search, GitBranch, Terminal, Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";
import { CallGraph } from "./components/CallGraph";

interface CodeChunk {
  id: string;
  file_path: string;
  function_name: string;
  code: string;
  calls: string[];
}

const SAMPLE_QUESTIONS = [
  "How does the parser filter out built-in Python functions?",
  "How does vector search combine with graph traversal?",
  "What happens when /ingest is called?",
];

export default function App() {
  const [repoPath, setRepoPath] = useState(".");
  const [ingestStatus, setIngestStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [question, setQuestion] = useState("");
  const [matches, setMatches] = useState<CodeChunk[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  function scrollToFunction(fnName: string) {
    const el = document.getElementById(`fn-${fnName}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleIngest() {
    setLoading(true);
    setErrorMsg("");
    setIngestStatus(null);
    try {
      const res = await fetch("http://127.0.0.1:8000/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_path: repoPath }),
      });
      const data = await res.json();
      if (res.ok) {
        setIngestStatus({ ok: true, text: `Indexed ${data.functions_indexed} functions` });
      } else {
        setIngestStatus({ ok: false, text: data.detail || "Failed to index repo" });
      }
    } catch {
      setIngestStatus({ ok: false, text: "Backend offline (start uvicorn on port 8000)" });
    } finally {
      setLoading(false);
    }
  }

  async function handleAsk(customQuery?: string) {
    const queryToRun = customQuery ?? question;
    if (!queryToRun.trim()) return;
    if (customQuery) setQuestion(customQuery);

    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: queryToRun, top_k: 2 }),
      });
      const data = await res.json();
      if (res.ok) {
        setMatches(data.matches);
      } else {
        setErrorMsg(data.detail || "Query failed");
      }
    } catch {
      setErrorMsg("Could not reach FastAPI server on port 8000.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-950 text-zinc-100">
      {/* Left Sidebar: Repository Controls */}
      <aside className="w-full md:w-80 border-b md:border-b-0 md:border-r border-zinc-800 bg-zinc-900/60 p-6 flex flex-col gap-6">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-semibold text-base tracking-tight">Code GPS</h1>
            <p className="text-xs text-zinc-400">Hybrid Graph + Vector RAG</p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-medium uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <FolderGit2 className="w-3.5 h-3.5" />
            Target Repository Path
          </label>
          <input
            value={repoPath}
            onChange={(e) => setRepoPath(e.target.value)}
            placeholder="e.g. . or C:/path/to/repo"
            className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            onClick={handleIngest}
            disabled={loading}
            className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 text-sm font-medium text-white transition cursor-pointer"
          >
            {loading ? "Processing..." : "Index Codebase"}
          </button>

          {ingestStatus && (
            <div
              className={`flex items-center gap-2 text-xs p-2.5 rounded-lg border ${ingestStatus.ok
                  ? "bg-emerald-950/40 border-emerald-800/60 text-emerald-300"
                  : "bg-red-950/40 border-red-800/60 text-red-300"
                }`}
            >
              {ingestStatus.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{ingestStatus.text}</span>
            </div>
          )}
        </div>

        <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            Starter Queries
          </p>
          <div className="flex flex-col gap-2">
            {SAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => handleAsk(q)}
                className="text-left text-xs text-zinc-300 hover:text-white bg-zinc-950/70 hover:bg-zinc-800/80 border border-zinc-800/80 rounded-lg p-2.5 transition cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Workspace: Search & Results */}
      <main className="flex-1 p-6 md:p-10 max-w-5xl">
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAsk()}
              placeholder="Ask an architectural question about your code..."
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button
            onClick={() => handleAsk()}
            disabled={loading}
            className="rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold transition cursor-pointer"
          >
            Ask GPS
          </button>
        </div>

        {errorMsg && (
          <div className="mb-6 flex items-center gap-2 rounded-xl bg-red-950/40 border border-red-800/60 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {matches.length === 0 && !errorMsg ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 p-12 text-center text-zinc-500 text-sm">
            Index a folder on the left, then ask a question or click a starter query to inspect matching functions and their call graph.
          </div>
        ) : (
          <>
            <CallGraph matches={matches} onSelectNode={scrollToFunction} />
            <div className="space-y-5">
              {matches.map((chunk) => (
                <div
                  id={`fn-${chunk.function_name}`}
                  key={chunk.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/70 overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="px-4 py-3 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2 bg-zinc-900">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-emerald-400">
                        {chunk.function_name}()
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-400 font-mono">
                        {chunk.file_path}
                      </span>
                    </div>

                    {chunk.calls.length > 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-zinc-300">
                        <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-zinc-500">Calls:</span>
                        {chunk.calls.map((fn) => (
                          <span
                            key={fn}
                            className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-mono"
                          >
                            {fn}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Code Body */}
                  <pre className="p-4 text-xs md:text-sm font-mono text-zinc-200 overflow-x-auto leading-relaxed bg-zinc-950/90">
                    {chunk.code}
                  </pre>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}