-- Study 1 schema — run in Supabase SQL editor (EU/Frankfurt project)
-- Copied verbatim from study1-spec.md. Do not alter table/column names or
-- constraints without updating the spec and the functions that depend on them.

create table participants (
  id uuid primary key default gen_random_uuid(),
  condition text not null check (condition in ('control','llm_anthropic','llm_openai')),
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  -- Added by the screening/consent flow (migration: study1_add_source_consent_columns).
  -- Not identifying data, so it stays on participants rather than participants_payment.
  source text check (source in ('prolific','student','curious')),
  consent_given boolean not null default false,
  consent_at timestamptz
);

-- GDPR boundary: participants_payment is a separate table from
-- participants/responses/llm_messages. No export query may join this table.
create table participants_payment (
  internal_id uuid primary key references participants(id),
  prolific_pid text
);

create table responses (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id),
  question_id text not null,
  question_type text not null check (question_type in ('probability','free_text')),
  answer_value text,
  created_at timestamptz not null default now()
);

create table llm_messages (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id),
  role text not null check (role in ('user','assistant')),
  content text not null,
  message_index int not null,
  created_at timestamptz not null default now()
);

create or replace function assign_and_create_participant(p_id uuid)
returns text as $$
declare
  selected text;
begin
  perform pg_advisory_xact_lock(42);

  select condition into selected
  from (
    select c as condition, count(p.id) as n
    from unnest(array['control','llm_anthropic','llm_openai']) c
    left join participants p on p.condition = c
    group by c
    order by n asc, random()
    limit 1
  ) sub;

  insert into participants (id, condition) values (p_id, selected);
  return selected;
end;
$$ language plpgsql;
