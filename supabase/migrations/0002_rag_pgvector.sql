-- Learnova RAG Upgrade: pgvector embeddings, hybrid retrieval, and AI evaluation metrics

create extension if not exists "vector";

-- 1. Extend course_documents with content hashing and indexing state
alter table public.course_documents
  add column if not exists content_hash text,
  add column if not exists indexing_status text not null default 'pending'
    check (indexing_status in ('pending', 'indexing', 'indexed', 'failed')),
  add column if not exists indexed_at timestamptz,
  add column if not exists indexing_error text,
  add column if not exists embedding_model text;

create index if not exists idx_course_documents_hash
  on public.course_documents(course_id, content_hash);

create index if not exists idx_course_documents_indexing_status
  on public.course_documents(indexing_status);

-- 2. Document chunks with pgvector embeddings and full-text search tsvector
create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.course_documents(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  instructor_id uuid not null references public.profiles(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  page_number integer check (page_number is null or page_number >= 1),
  content text not null,
  content_tsv tsvector generated always as (to_tsvector('english', content)) stored,
  token_estimate integer not null default 0 check (token_estimate >= 0),
  embedding vector(768),
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

create index if not exists idx_document_chunks_course_doc
  on public.document_chunks(course_id, document_id);

create index if not exists idx_document_chunks_tsv
  on public.document_chunks using gin (content_tsv);

create index if not exists idx_document_chunks_embedding
  on public.document_chunks using hnsw (embedding vector_cosine_ops);

alter table public.document_chunks enable row level security;

create policy "Instructors can manage chunks for own courses"
  on public.document_chunks for all
  using (public.is_course_instructor(course_id))
  with check (
    public.is_course_instructor(course_id)
    and instructor_id = auth.uid()
  );

-- 3. Link generated questions to their primary retrieved chunk & page when available
alter table public.questions
  add column if not exists source_chunk_id uuid references public.document_chunks(id) on delete set null,
  add column if not exists page_number integer check (page_number is null or page_number >= 1);

-- 4. AI generation evaluation & audit runs
create table if not exists public.ai_generation_runs (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  document_id uuid references public.course_documents(id) on delete set null,
  quiz_id uuid references public.quizzes(id) on delete set null,
  instructor_id uuid not null references public.profiles(id) on delete cascade,
  query_text text not null,
  model text not null,
  retrieved_chunk_count integer not null default 0,
  generated_count integer not null default 0,
  accepted_count integer not null default 0,
  rejected_count integer not null default 0,
  precision_at_k numeric(5,4),
  evidence_coverage numeric(5,4),
  duplicate_rate numeric(5,4),
  question_validity numeric(5,4),
  latency_ms integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_generation_runs_course
  on public.ai_generation_runs(course_id, created_at desc);

alter table public.ai_generation_runs enable row level security;

create policy "Instructors can manage AI runs for own courses"
  on public.ai_generation_runs for all
  using (public.is_course_instructor(course_id))
  with check (
    public.is_course_instructor(course_id)
    and instructor_id = auth.uid()
  );

-- 5. Hybrid semantic + keyword retrieval RPC (scoped by course_id & RLS)
create or replace function public.match_document_chunks(
  p_course_id uuid,
  p_document_id uuid default null,
  p_query_embedding vector(768) default null,
  p_query_text text default '',
  p_match_count integer default 8
)
returns table (
  id uuid,
  document_id uuid,
  chunk_index integer,
  page_number integer,
  content text,
  semantic_score double precision,
  keyword_score double precision,
  combined_score double precision
)
language sql
stable
security invoker
set search_path = public
as $$
  with query_input as (
    select
      case
        when nullif(trim(p_query_text), '') is not null
        then websearch_to_tsquery('english', trim(p_query_text))
        else null::tsquery
      end as tsq
  ),
  scored as (
    select
      dc.id,
      dc.document_id,
      dc.chunk_index,
      dc.page_number,
      dc.content,
      case
        when p_query_embedding is not null and dc.embedding is not null
        then greatest(0.0, 1.0 - (dc.embedding <=> p_query_embedding))::double precision
        else 0.0::double precision
      end as semantic_score,
      case
        when qi.tsq is not null and dc.content_tsv @@ qi.tsq
        then least(1.0, ts_rank_cd(dc.content_tsv, qi.tsq))::double precision
        else 0.0::double precision
      end as keyword_score
    from public.document_chunks dc
    cross join query_input qi
    where dc.course_id = p_course_id
      and (p_document_id is null or dc.document_id = p_document_id)
      and public.is_course_instructor(dc.course_id)
  )
  select
    s.id,
    s.document_id,
    s.chunk_index,
    s.page_number,
    s.content,
    s.semantic_score,
    s.keyword_score,
    case
      when p_query_embedding is not null and nullif(trim(p_query_text), '') is not null
      then (0.7 * s.semantic_score + 0.3 * s.keyword_score)
      when p_query_embedding is not null
      then s.semantic_score
      else s.keyword_score
    end as combined_score
  from scored s
  order by combined_score desc, s.chunk_index asc
  limit greatest(1, least(p_match_count, 30));
$$;
