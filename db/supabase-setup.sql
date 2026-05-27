-- SupplyLens — Supabase pgvector setup
-- Run this in the Supabase SQL editor before the first ingest.

create extension if not exists vector;

create table supplylens_document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id text not null,
  supplier_name text not null,
  document_type text not null,
  chunk_index integer not null,
  chunk_text text not null,
  embedding vector(1536)
);

create index supplylens_document_chunks_embedding_idx
on supplylens_document_chunks
using ivfflat (embedding vector_cosine_ops)
with (lists = 100);

create or replace function supplylens_match_documents(
  query_embedding vector(1536),
  match_threshold float default 0.75,
  match_count int default 5
)
returns table (
  id uuid,
  document_id text,
  supplier_name text,
  document_type text,
  chunk_index integer,
  chunk_text text,
  similarity float
)
language sql stable
as $$
  select
    id,
    document_id,
    supplier_name,
    document_type,
    chunk_index,
    chunk_text,
    1 - (embedding <=> query_embedding) as similarity
  from supplylens_document_chunks
  where 1 - (embedding <=> query_embedding) > match_threshold
  order by similarity desc
  limit match_count;
$$;
