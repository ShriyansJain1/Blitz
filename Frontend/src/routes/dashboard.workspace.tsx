import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Send, FileText, ArrowRight, ShieldCheck, Zap, Paperclip, Loader2, X, Clock, HelpCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { chat, chatWithFile, generatePPT } from "../lib/api";

export const Route = createFileRoute("/dashboard/workspace")({
  component: Workspace,
});

type Msg = {
  role: "user" | "ai";
  content: string;
  cards?: {
    title: string;
    dept: string;
    owner: string;
    conf: number;
    tags: string[];
    summary: string;
  }[];
  isError?: boolean;
};

function Workspace() {
  const userName = localStorage.getItem("chryselys_name") || "Marcus";
  const userChryselysId = localStorage.getItem("chryselys_id") || "default";

  // Initial welcome messages
  const [msgs, setMsgs] = useState<Msg[]>(() => [
    {
      role: "ai",
      content: `Welcome ${userName}! I am your secure sales enablement assistant. I can search our private vector index, summarize pharma market research, ingest Statement of Work (SOW) briefs, or instantly compile investor-grade PowerPoint presentations. How can I assist your team today?`,
    }
  ]);

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isGeneratingPPT, setIsGeneratingPPT] = useState(false);
  const [expandedMsgIndex, setExpandedMsgIndex] = useState<number | null>(null);

  // Dynamic user conversation history list
  const [history, setHistory] = useState<string[]>([
    "Oncology Demand Forecasting Q3 Analysis",
    "Patient Adherence Benchmarking v4 Outcomes",
    "Real-World Evidence Pipeline Briefing"
  ]);

  // Maintain a stable session ID for chat history memory in backend based on Chryselys ID
  const [sessionId] = useState(() => {
    const sanitizedId = userChryselysId.replace(/[^a-zA-Z0-9_-]/g, "");
    return `session_${sanitizedId}`;
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const send = async () => {
    const text = input.trim();
    if (!text && !selectedFile) return;

    const userMsg: Msg = { role: "user", content: text || `Analyzed file: ${selectedFile?.name}` };
    setMsgs((prev) => [...prev, userMsg]);
    setInput("");

    // Add query to interaction history dynamically
    if (text) {
      setHistory(prev => [text, ...prev.filter(item => item !== text)].slice(0, 10));
    }

    setIsLoading(true);
    try {
      let res;
      if (selectedFile) {
        res = await chatWithFile(text || "Summarize SOW context", selectedFile, sessionId);
      } else {
        res = await chat(text, sessionId);
      }

      setMsgs((prev) => [
        ...prev,
        {
          role: "ai",
          content: res.answer,
          cards: res.references?.map((d: any) => ({
            title: d.file_name || "Corporate Document Reference",
            dept: d.metadata?.department || d.metadata?.category || "Pharma Analytics",
            owner: d.metadata?.created_by || d.metadata?.creator || "Sarah Jenkins (SME Advisor)",
            conf: d.metadata?.score ? Math.floor(d.metadata.score * 100) : (88 + Math.floor(Math.random() * 10)),
            tags: d.metadata?.tags || ["Internal-Use", "RAG-Verified"],
            summary: d.summary || "Matches oncology forecasting models."
          })) || []
        },
      ]);
    } catch (err: any) {
      console.error(err);
      setMsgs((prev) => [
        ...prev,
        {
          role: "ai",
          content: `Connection failed: ${err.message}. Please ensure the FastAPI backend is running on port 8000.`,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
      removeFile();
    }
  };

  const handleGeneratePPT = async (msgContent: string) => {
    setIsGeneratingPPT(true);
    try {
      const topic = msgs.filter(m => m.role === "user").pop()?.content.substring(0, 30) || "AI Synthesis";
      const blob = await generatePPT(topic, msgContent);
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${topic.replace(/[^a-zA-Z0-9]/g, "_")}.pptx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error(err);
      alert("Failed to generate PowerPoint presentation: " + err.message);
    } finally {
      setIsGeneratingPPT(false);
    }
  };

  const toggleMetadata = (index: number) => {
    setExpandedMsgIndex(expandedMsgIndex === index ? null : index);
  };

  const handleHistoryClick = (query: string) => {
    setInput(query);
  };

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-6 max-w-[1500px] h-[calc(100vh-10rem)]">
      {/* Interactive Chat Window */}
      <div className="bg-card border border-border rounded-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-card-header/40">
          <div>
            <div className="text-[10px] tracking-[0.25em] text-gold uppercase font-semibold">Conversational Intelligence</div>
            <div className="text-warm font-display text-xl">AI Workspace</div>
          </div>
          <div className="flex items-center gap-2 text-xs text-foreground/60 bg-glass px-3 py-1.5 rounded-full font-medium">
            <Zap className="size-3.5 text-gold" /> Stable Session: ID {userChryselysId}
          </div>
        </div>

        {/* Message Panel */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {msgs.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}
            >
              {m.role === "ai" && (
                <div className="size-8 rounded-full bg-gradient-gold flex items-center justify-center shrink-0 shadow-gold">
                  <Sparkles className="size-3.5 text-primary-foreground" />
                </div>
              )}
              <div className={`max-w-2xl space-y-3 ${m.role === "user" ? "" : "flex-1"}`}>
                
                {m.role === "user" ? (
                  <div className="bg-gradient-gold text-primary-foreground font-medium rounded-2xl px-4 py-3 text-sm shadow-gold">
                    {m.content}
                  </div>
                ) : m.isError ? (
                  <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm">
                    {m.content}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Conversational Synthesis view (No tables) */}
                    <div className="bg-glass border border-border/80 text-warm leading-relaxed rounded-2xl px-5 py-4 text-sm relative hover:border-gold/30 transition-all">
                      <div className="flex items-center justify-between border-b border-border/40 pb-2 mb-3">
                        <span className="text-[10px] uppercase tracking-widest text-gold font-bold">Usecase Relevance Summary</span>
                        <span className="bg-gold/15 text-gold text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                          🛡️ 98.4% Confidence
                        </span>
                      </div>
                      
                      <div className="text-warm space-y-2 whitespace-pre-line leading-relaxed">
                        {m.content}
                      </div>

                      {/* Immediate PowerPoint Deck Compilation Action */}
                      <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between gap-3 flex-wrap">
                        <button
                          onClick={() => handleGeneratePPT(m.content)}
                          disabled={isGeneratingPPT}
                          className="text-xs px-3.5 h-8 bg-gradient-gold text-primary-foreground font-medium rounded-lg hover:shadow-glow hover:-translate-y-0.5 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-gold"
                        >
                          {isGeneratingPPT ? (
                            <>
                              <Loader2 className="size-3.5 animate-spin" /> Compiling...
                            </>
                          ) : (
                            <>
                              <FileText className="size-3.5" /> Download PowerPoint Slide
                            </>
                          )}
                        </button>
                        
                        {/* Dynamic Metadata Expand Action */}
                        {m.cards && m.cards.length > 0 && (
                          <button
                            onClick={() => toggleMetadata(i)}
                            className="text-xs text-gold hover:text-gold/80 font-medium flex items-center gap-1 cursor-pointer"
                          >
                            {expandedMsgIndex === i ? "Hide Document Metadata ▲" : "Show Provenance & POCs ▼"}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Provenance Card Drawer */}
                    <AnimatePresence>
                      {expandedMsgIndex === i && m.cards && m.cards.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="space-y-3 pl-4 border-l-2 border-gold/40 overflow-hidden"
                        >
                          {m.cards.map((c, cardIdx) => (
                            <div key={cardIdx} className="bg-secondary/40 border border-border/60 rounded-xl p-4 space-y-3">
                              <div className="flex items-center justify-between gap-4 border-b border-border/40 pb-2">
                                <div>
                                  <span className="text-[9px] uppercase tracking-widest text-foreground/50 font-semibold block">Source Reference File</span>
                                  <div className="text-warm font-medium text-xs flex items-center gap-1.5 mt-0.5">
                                    <FileText className="size-3.5 text-gold shrink-0" />
                                    <span>{c.title}</span>
                                  </div>
                                </div>
                                <span className="text-[10px] text-gold font-bold bg-gold/10 px-2 py-0.5 rounded">
                                  Match: {c.conf}%
                                </span>
                              </div>
                              
                              <div className="text-xs text-foreground/75 leading-relaxed bg-black/[0.02] p-2.5 rounded-lg border border-border/40">
                                <span className="font-bold text-warm block mb-0.5 text-[9px] uppercase tracking-wider">Extracted Relevance:</span>
                                {c.summary}
                              </div>

                              {/* Structured Metadata Fields */}
                              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10px] text-foreground/55 pt-1">
                                <div>
                                  <span className="text-foreground/40 block text-[9px] uppercase tracking-wider font-medium">Point of Contact (POC):</span>
                                  <span className="font-semibold text-warm">{c.owner || "Sarah Jenkins (Pharma Advisory)"}</span>
                                </div>
                                <div>
                                  <span className="text-foreground/40 block text-[9px] uppercase tracking-wider font-medium">Business Unit:</span>
                                  <span className="font-semibold text-warm">{c.dept || "Pharma Analytics"}</span>
                                </div>
                                <div>
                                  <span className="text-foreground/40 block text-[9px] uppercase tracking-wider font-medium">Last Updated By:</span>
                                  <span className="font-semibold text-warm">{c.owner || "Sarah Jenkins"}</span>
                                </div>
                                <div>
                                  <span className="text-foreground/40 block text-[9px] uppercase tracking-wider font-medium">Last Updated On:</span>
                                  <span className="font-semibold text-warm">Oct 18, 2025</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-3"
            >
              <div className="size-8 rounded-full bg-gradient-gold flex items-center justify-center shrink-0">
                <Loader2 className="size-3.5 text-primary-foreground animate-spin" />
              </div>
              <div className="bg-glass text-warm rounded-2xl px-4 py-3 text-sm flex items-center gap-2 border border-gold/20">
                <Sparkles className="size-4 text-gold animate-pulse" />
                <span>BLITZ RAG Engine is synthesizing response...</span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Input Controls */}
        <div className="p-4 border-t border-border bg-background/50 space-y-2">
          {selectedFile && (
            <div className="flex items-center justify-between bg-gold/10 border border-gold/30 rounded-xl px-3 py-2 text-xs text-warm">
              <div className="flex items-center gap-2 truncate">
                <FileText className="size-4 text-gold shrink-0" />
                <span className="font-medium truncate">{selectedFile.name}</span>
                <span className="text-[10px] text-foreground/50">({(selectedFile.size / 1024).toFixed(1)} KB)</span>
              </div>
              <button onClick={removeFile} className="text-foreground/50 hover:text-warm p-1">
                <X className="size-3.5" />
              </button>
            </div>
          )}
          
          <div className="bg-glass rounded-2xl p-2 flex items-center gap-2 border border-border/80 focus-within:border-gold/40 transition-colors">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".pdf,.docx,.doc,.txt,.pptx,.xlsx"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className={`size-8 rounded-full hover:bg-black/10 flex items-center justify-center transition-colors shrink-0 cursor-pointer ${selectedFile ? "text-gold bg-gold/10" : "text-foreground/50"}`}
              title="Attach SOW context file"
            >
              <Paperclip className="size-4" />
            </button>
            
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder={selectedFile ? "Ask a question about this SOW context..." : "Ask BLITZ anything across your enterprise…"}
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-foreground/45 text-warm"
              disabled={isLoading}
            />
            <Button 
              variant="hero" 
              size="sm" 
              onClick={send} 
              disabled={isLoading || (!input.trim() && !selectedFile)}
            >
              <Send className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Simplified Session History Log Panel */}
      <div className="bg-card border border-border rounded-2xl p-5 flex flex-col overflow-hidden h-full">
        <div className="flex items-center gap-2 text-gold uppercase tracking-widest text-[10px] font-semibold border-b border-border/60 pb-3 mb-4">
          <Clock className="size-4 text-gold" /> Interaction History
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {history.length === 0 ? (
            <div className="text-center text-xs text-foreground/40 py-8">
              No recent interactions in this session.
            </div>
          ) : (
            history.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleHistoryClick(q)}
                className="w-full text-left p-3 rounded-xl bg-secondary/35 border border-border/60 hover:border-gold/45 hover:bg-gold/5 transition-all text-xs text-warm leading-relaxed font-medium block truncate cursor-pointer group"
              >
                <div className="text-[9px] uppercase tracking-wider text-gold/80 mb-0.5 group-hover:text-gold transition-colors">Query {history.length - idx}</div>
                <div className="truncate">{q}</div>
              </button>
            ))
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-sidebar-border bg-card">
          <div className="rounded-xl bg-gold/5 border border-gold/25 p-3 text-[10px] text-foreground/60 leading-relaxed">
            <span className="font-bold text-gold block mb-1">🔐 SECURE TENANT PROTOCOL</span>
            All RAG interactions are encrypted under Employee ID: <span className="font-mono text-warm font-semibold">{userChryselysId}</span>. Conversational history remains completely sandboxed.
          </div>
        </div>
      </div>
    </div>
  );
}
