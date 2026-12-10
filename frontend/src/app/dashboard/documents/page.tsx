"use client";

import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  RiUploadCloud2Line, RiFileTextLine, RiDeleteBin6Line,
  RiSearchLine, RiLoader4Line, RiCheckboxCircleLine,
  RiCloseCircleLine, RiChatSmile2Line, RiFilePdf2Line,
  RiFileWord2Line, RiMarkdownLine, RiFileExcel2Line,
} from "react-icons/ri";
import { api, extractErrorMessage } from "@/lib/api";
import { Document } from "@/types";
import { TopBar } from "@/components/layout/TopBar";
import { formatDistanceToNow } from "date-fns";
import { clsx } from "clsx";
import toast from "react-hot-toast";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const FILE_ICON: Record<string, React.ElementType> = {
  pdf: RiFilePdf2Line, docx: RiFileWord2Line,
  txt: RiFileTextLine, md: RiMarkdownLine, csv: RiFileExcel2Line,
};
const FILE_ICON_COLOR: Record<string, string> = {
  pdf: "text-red-400", docx: "text-blue-400",
  txt: "text-gray-400", md: "text-purple-400", csv: "text-emerald-400",
};
const STATUS_STYLES: Record<string, string> = {
  processing: "text-yellow-400 bg-yellow-900/30",
  ready:      "text-emerald-400 bg-emerald-900/30",
  failed:     "text-red-400 bg-red-900/30",
};

export default function DocumentsPage() {
  const [query, setQuery]             = useState("");
  const [queryResult, setQueryResult] = useState<any>(null);
  const [queryLoading, setQueryLoading] = useState(false);
  const [dragging, setDragging]       = useState(false);
  const [uploading, setUploading]     = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();

  const { data: docs = [], isLoading } = useQuery<Document[]>({
    queryKey: ["documents"],
    queryFn: () => api.get("/documents/").then(r => r.data),
    refetchInterval: 4000,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => { toast.success("Deleted."); qc.invalidateQueries({ queryKey: ["documents"] }); },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  // Upload using axios directly — token auto-injected by interceptor
  const uploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    for (const file of Array.from(files)) {
      try {
        const form = new FormData();
        form.append("file", file);
        await api.post("/documents/upload", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success(`${file.name} uploaded!`);
        qc.invalidateQueries({ queryKey: ["documents"] });
      } catch (err: any) {
        const msg = err?.response?.data?.detail ?? err?.message ?? "Upload failed";
        toast.error(`${file.name}: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`);
      }
    }
    setUploading(false);
    // Reset input so same file can be re-uploaded
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleQuery = async () => {
    if (!query.trim()) return;
    setQueryLoading(true);
    try {
      const res = await api.post("/documents/query", { query: query.trim(), top_k: 5 });
      setQueryResult(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setQueryLoading(false);
    }
  };

  const readyDocs = docs.filter((d) => d.status === "ready");

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <TopBar title="Documents" subtitle="Upload and query documents with RAG" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Upload Zone */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-white">Upload Documents</h2>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.md,.csv"
            className="hidden"
            onChange={(e) => uploadFiles(e.target.files)}
          />

          {/* Drop / click zone */}
          <div
            onClick={() => !uploading && fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              uploadFiles(e.dataTransfer.files);
            }}
            className={clsx(
              "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all select-none",
              dragging   ? "border-brand-500 bg-brand-900/20" :
              uploading  ? "border-yellow-500/50 bg-yellow-900/10 cursor-wait" :
                           "border-white/20 hover:border-brand-500/60 hover:bg-white/[0.03]"
            )}
          >
            {uploading
              ? <RiLoader4Line size={28} className="text-yellow-400 mx-auto mb-3 animate-spin" />
              : <RiUploadCloud2Line size={28} className="text-gray-400 mx-auto mb-3" />
            }
            <p className="text-sm font-medium text-white">
              {uploading ? "Uploading…" : dragging ? "Drop here!" : "Click to select files"}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              or drag & drop · PDF, DOCX, TXT, MD, CSV · Max 50 MB
            </p>
          </div>

          {/* Document list */}
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <RiLoader4Line size={20} className="animate-spin text-brand-400" />
              </div>
            ) : docs.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-8">No documents yet.</p>
            ) : (
              docs.map((doc) => {
                const DocIcon   = FILE_ICON[doc.file_type]       ?? RiFileTextLine;
                const iconColor = FILE_ICON_COLOR[doc.file_type] ?? "text-gray-400";
                return (
                  <div key={doc.id} className="glass-card p-3 flex items-center gap-3 group">
                    <DocIcon size={20} className={clsx("flex-shrink-0", iconColor)} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-white truncate">{doc.original_name}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap text-xs text-gray-500">
                        <span>{(doc.file_size / 1024).toFixed(0)} KB</span>
                        {doc.chunk_count > 0 && <span>{doc.chunk_count} chunks</span>}
                        <span>{formatDistanceToNow(new Date(doc.created_at), { addSuffix: true })}</span>
                      </div>
                    </div>
                    <span className={clsx("status-badge text-xs flex-shrink-0", STATUS_STYLES[doc.status])}>
                      {doc.status === "processing" && <RiLoader4Line size={10} className="animate-spin" />}
                      {doc.status === "ready"      && <RiCheckboxCircleLine size={10} />}
                      {doc.status === "failed"     && <RiCloseCircleLine size={10} />}
                      <span className="hidden sm:inline capitalize">{doc.status}</span>
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(doc.id); }}
                      className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg hover:bg-red-900/30 flex items-center justify-center text-gray-500 hover:text-red-400 transition-all"
                    >
                      <RiDeleteBin6Line size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RAG Query */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-white">Ask Your Documents</h2>

          {readyDocs.length === 0 ? (
            <div className="glass-card p-8 text-center text-gray-500">
              <RiFileTextLine size={28} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">Upload a document first to start asking questions.</p>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleQuery()}
                  placeholder="Ask anything about your documents…"
                  className="input-field flex-1"
                />
                <button
                  onClick={handleQuery}
                  disabled={queryLoading || !query.trim()}
                  className="btn-primary flex-shrink-0"
                >
                  {queryLoading
                    ? <RiLoader4Line size={14} className="animate-spin" />
                    : <RiSearchLine  size={14} />}
                </button>
              </div>

              <AnimatePresence>
                {queryResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card p-4 space-y-4"
                  >
                    <div className="flex items-center gap-2 text-xs text-brand-400">
                      <RiChatSmile2Line size={14} />
                      <span>Answer ({queryResult.tokens_used} tokens)</span>
                    </div>
                    <div className="prose-agentx">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {queryResult.answer}
                      </ReactMarkdown>
                    </div>
                    {queryResult.sources?.length > 0 && (
                      <div className="border-t border-white/5 pt-3 space-y-1">
                        <p className="text-xs text-gray-500 font-medium">Sources</p>
                        {queryResult.sources.map((s: any, i: number) => (
                          <p key={i} className="text-xs text-gray-600">
                            {s.document} — chunk {s.chunk} (score: {s.score})
                          </p>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
