import { useRef, useState } from 'react';
import { CloudUpload, FileText, Search, Send, CircleCheck, Loader2 } from 'lucide-react';
import { GlassPanel, GlassButton, StateMessage } from '../components/glass/GlassPanel';
import { uploadDocument, searchDocuments, askDocument } from '../services/documents';
import { APIClientError, defaultRoleContext } from '../services/api';
import { ALLOWED_UPLOAD_EXTENSIONS, DOCUMENT_TYPE_OPTIONS, MAX_UPLOAD_SIZE_MB } from '../config';
import type {
  DocumentAskResponse,
  DocumentSearchResponse,
  DocumentUploadResponse,
} from '../types/api';

interface UploadState {
  status: 'idle' | 'uploading' | 'success' | 'error';
  progress: number;
  result?: DocumentUploadResponse;
  error?: string;
}

const ACCEPT_ATTR = ALLOWED_UPLOAD_EXTENSIONS.map((ext) => `.${ext}`).join(',');

export function DocumentAnalysis() {
  const [documentType, setDocumentType] = useState<string>('other');
  const [claimIdInput, setClaimIdInput] = useState<string>('');
  const [policyIdInput, setPolicyIdInput] = useState<string>('');
  const [uploadState, setUploadState] = useState<UploadState>({ status: 'idle', progress: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchState, setSearchState] = useState<{
    status: 'idle' | 'loading' | 'success' | 'error';
    result?: DocumentSearchResponse;
    error?: string;
  }>({ status: 'idle' });

  const [question, setQuestion] = useState('');
  const [askState, setAskState] = useState<{
    status: 'idle' | 'loading' | 'success' | 'error';
    result?: DocumentAskResponse;
    error?: string;
  }>({ status: 'idle' });

  const validateAndUpload = async (file: File) => {
    const ext = file.name.toLowerCase().split('.').pop();
    if (!ext || !ALLOWED_UPLOAD_EXTENSIONS.includes(ext)) {
      setUploadState({
        status: 'error',
        progress: 0,
        error: `Unsupported file type. Allowed: ${ALLOWED_UPLOAD_EXTENSIONS.join(', ')}`,
      });
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_MB * 1024 * 1024) {
      setUploadState({
        status: 'error',
        progress: 0,
        error: `File exceeds the ${MAX_UPLOAD_SIZE_MB} MB limit.`,
      });
      return;
    }
    if (!claimIdInput.trim() && !policyIdInput.trim()) {
      setUploadState({
        status: 'error',
        progress: 0,
        error: 'The backend requires a Claim ID or Policy ID association for every upload.',
      });
      return;
    }

    setUploadState({ status: 'uploading', progress: 0 });
    try {
      const result = await uploadDocument(
        {
          file,
          documentType,
          claimId: claimIdInput.trim() ? Number(claimIdInput.trim()) : undefined,
          policyId: policyIdInput.trim() ? Number(policyIdInput.trim()) : undefined,
        },
        defaultRoleContext,
        (percent) => setUploadState((prev) => ({ ...prev, progress: percent })),
      );
      setUploadState({ status: 'success', progress: 100, result });
    } catch (err) {
      setUploadState({
        status: 'error',
        progress: 0,
        error: err instanceof APIClientError ? `${err.message}${err.detailText ? ` — ${err.detailText}` : ''}` : 'Upload failed.',
      });
    }
  };

  const runSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearchState({ status: 'loading' });
    try {
      const result = await searchDocuments({ query: searchQuery.trim(), top_k: 8 }, defaultRoleContext);
      setSearchState({ status: 'success', result });
    } catch (err) {
      setSearchState({
        status: 'error',
        error: err instanceof APIClientError ? err.message : 'Search failed.',
      });
    }
  };

  const runAsk = async () => {
    if (!question.trim()) return;
    setAskState({ status: 'loading' });
    try {
      const result = await askDocument({ question: question.trim(), top_k: 4 }, defaultRoleContext);
      setAskState({ status: 'success', result });
    } catch (err) {
      setAskState({
        status: 'error',
        error: err instanceof APIClientError ? err.message : 'Question failed.',
      });
    }
  };

  return (
    <div className="space-y-10">
      <section>
        <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-neutral-500">Document Intelligence</p>
        <h1 className="mt-2 text-4xl font-semibold italic tracking-tight text-black md:text-5xl">
          Read every clause.
        </h1>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassPanel className="p-6 md:p-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">Ingest</p>
          <h2 className="mt-1 text-xl font-semibold italic tracking-tight">Upload document</h2>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block sm:col-span-1">
              <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">Doc type</span>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2 text-sm"
              >
                {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">Claim ID</span>
              <input
                type="number"
                min={1}
                value={claimIdInput}
                onChange={(e) => setClaimIdInput(e.target.value)}
                placeholder="e.g. 1"
                className="mt-1 w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">Policy ID</span>
              <input
                type="number"
                min={1}
                value={policyIdInput}
                onChange={(e) => setPolicyIdInput(e.target.value)}
                placeholder="e.g. 1"
                className="mt-1 w-full rounded-xl border border-black/10 bg-white/80 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) validateAndUpload(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`mt-4 cursor-pointer rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              isDragging ? 'border-black bg-black/[0.03]' : 'border-neutral-300 hover:border-neutral-400'
            }`}
          >
            <CloudUpload size={28} className="mx-auto text-neutral-400" strokeWidth={1.5} />
            <p className="mt-3 text-sm font-medium">Drag & drop or click to select a file</p>
            <p className="mt-1 text-xs text-neutral-500">
              {ALLOWED_UPLOAD_EXTENSIONS.map((e) => e.toUpperCase()).join(' · ')} &middot; max {MAX_UPLOAD_SIZE_MB} MB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPT_ATTR}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) validateAndUpload(file);
                e.target.value = '';
              }}
            />
          </div>

          {uploadState.status === 'uploading' && (
            <div className="mt-4">
              <div className="flex items-center gap-2 text-sm text-neutral-600">
                <Loader2 size={14} className="animate-spin" /> Uploading… {uploadState.progress}%
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/[0.06]">
                <div className="h-full rounded-full bg-black transition-all" style={{ width: `${uploadState.progress}%` }} />
              </div>
            </div>
          )}

          {uploadState.status === 'success' && uploadState.result && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <CircleCheck size={15} /> {uploadState.result.filename}
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                {uploadState.result.page_count} pages · {uploadState.result.total_chunks} chunks ·{' '}
                {uploadState.result.indexed_in_vector_store ? 'Vector indexed' : 'Indexing failed'}
                {uploadState.result.ocr_applied ? ' · OCR applied' : ''}
              </p>
            </div>
          )}

          {uploadState.status === 'error' && (
            <StateMessage tone="error" title="Upload failed" message={uploadState.error ?? ''} />
          )}
        </GlassPanel>

        <GlassPanel className="p-6 md:p-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">Semantic Retrieval</p>
          <h2 className="mt-1 text-xl font-semibold italic tracking-tight">Search documents</h2>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              runSearch();
            }}
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clauses, exclusions, waiting periods…"
              className="flex-1 rounded-xl border border-black/10 bg-white/80 px-4 py-2.5 text-sm"
            />
            <GlassButton type="submit" active className="flex items-center gap-2">
              <Search size={15} /> Search
            </GlassButton>
          </form>

          {searchState.status === 'loading' && <p className="mt-4 text-sm text-neutral-500">Searching…</p>}
          {searchState.status === 'error' && (
            <StateMessage tone="error" title="Search failed" message={searchState.error ?? ''} />
          )}
          {searchState.status === 'success' && searchState.result && (
            <div className="mt-4 space-y-3">
              <p className="text-xs uppercase tracking-wider text-neutral-500">
                {searchState.result.total_results} result(s)
              </p>
              {searchState.result.results.map((r) => (
                <div key={r.chunk_id} className="rounded-xl border border-black/5 bg-white/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      <FileText size={13} /> {r.filename ?? 'Unknown document'}
                    </span>
                    {r.similarity_score !== null && r.similarity_score !== undefined && (
                      <span className="text-xs text-neutral-500">
                        {(r.similarity_score * 100).toFixed(0)}% match
                      </span>
                    )}
                  </div>
                  {r.clause_or_section_ref && (
                    <p className="mt-1 text-[11px] uppercase tracking-wider text-neutral-500">
                      {r.clause_or_section_ref} · page {r.page_number}
                    </p>
                  )}
                  <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-neutral-700">{r.text}</p>
                </div>
              ))}
              {searchState.result.total_results === 0 && (
                <StateMessage title="No matches" message="No indexed chunks matched this query." />
              )}
            </div>
          )}
        </GlassPanel>
      </section>

      <section>
        <GlassPanel className="p-6 md:p-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">Grounded Q&A</p>
          <h2 className="mt-1 text-xl font-semibold italic tracking-tight">Ask the documents</h2>
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              runAsk();
            }}
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What is the waiting period for cataract surgery?"
              className="flex-1 rounded-xl border border-black/10 bg-white/80 px-4 py-2.5 text-sm"
            />
            <GlassButton type="submit" active className="flex items-center gap-2">
              <Send size={15} /> Ask
            </GlassButton>
          </form>

          {askState.status === 'loading' && <p className="mt-4 text-sm text-neutral-500">Thinking…</p>}
          {askState.status === 'error' && (
            <StateMessage tone="error" title="Question failed" message={askState.error ?? ''} />
          )}
          {askState.status === 'success' && askState.result && (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-black/5 bg-white/70 p-5">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-800">
                  {askState.result.answer}
                </p>
                <p className="mt-3 text-[11px] uppercase tracking-wider text-neutral-400">
                  {askState.result.grounded ? 'Grounded in retrieved chunks' : 'No indexed chunks found'}
                  {askState.result.model_used ? ` · model: ${askState.result.model_used}` : ''}
                </p>
              </div>
              {askState.result.citations.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Citations</p>
                  <ul className="mt-2 space-y-2">
                    {askState.result.citations.map((c) => (
                      <li key={c.chunk_id} className="rounded-lg border border-black/5 bg-white/60 px-4 py-3">
                        <p className="text-xs font-medium text-neutral-600">
                          {c.filename ?? 'Document'} · {c.clause_or_section_ref ?? `page ${c.page_number}`}
                        </p>
                        <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-neutral-600">{c.text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </GlassPanel>
      </section>
    </div>
  );
}
