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
  consent_at timestamptz,
  -- created_at is the start time; completed_at (migration:
  -- study1_add_completed_at) is set by /complete and is the end time.
  completed_at timestamptz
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
  -- single_choice/numeric/multi_select/true_false added by migration
  -- study1_add_demographics_question_types for the fixed post-prediction
  -- questionnaire (gender, age, engagement methods, attention check).
  -- multi_select answers are stored as a JSON string:
  -- {"selected": ["looked_up_online","other"], "other_text": "..."}
  question_type text not null check (question_type in ('probability','free_text','single_choice','numeric','multi_select','true_false')),
  answer_value text,
  created_at timestamptz not null default now(),
  -- response_time_ms (migration: study1_add_response_time_and_practice_flag)
  -- is ms between the question page mounting and the answer being submitted.
  -- Only set for the 10 real prediction questions, null on demographics rows.
  response_time_ms integer
);

create table llm_messages (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id),
  role text not null check (role in ('user','assistant')),
  content text not null,
  message_index int not null,
  created_at timestamptz not null default now(),
  -- is_practice (migration: study1_add_response_time_and_practice_flag) marks
  -- messages sent on the practice page. Practice is capped at 1 user message,
  -- tracked separately from the 10-message real-study budget in chat.js.
  is_practice boolean not null default false,
  -- question_id (migration: study1_add_question_id_to_llm_messages) ties each
  -- chat message to the question it was sent under. Each question gets its
  -- own 10-message budget — the cap in chat.js is scoped by
  -- (participant_id, question_id), not just participant_id, so the
  -- conversation restarts fresh on every question instead of sharing one
  -- study-wide budget.
  question_id text
);

-- Tab-switch / attention tracking (migration: study1_add_attention_events).
-- Logged silently from the frontend via visibilitychange — not shown to
-- participants. Query count per participant with:
--   select participant_id, count(*) from attention_events
--   where event_type = 'tab_hidden' group by participant_id;
create table attention_events (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id),
  event_type text not null check (event_type in ('tab_hidden','tab_visible')),
  created_at timestamptz not null default now()
);

create index attention_events_participant_id_idx on attention_events(participant_id);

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
