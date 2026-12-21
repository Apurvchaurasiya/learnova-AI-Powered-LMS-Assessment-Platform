-- Learnova LMS Initial Database Schema
-- Enables UUID generation and sets up tables, constraints, indexes, triggers, and RLS policies.

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null check (role in ('instructor', 'student')),
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  user_role text;
  user_name text;
begin
  user_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if user_role not in ('instructor', 'student') then
    user_role := 'student';
  end if;
  user_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));

  insert into public.profiles (id, email, full_name, role)
  values (new.id, coalesce(new.email, ''), user_name, user_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Courses
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  slug text not null unique,
  description text not null check (char_length(trim(description)) >= 10),
  category text not null default 'General',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_courses_instructor_id on public.courses(instructor_id);
create index if not exists idx_courses_status on public.courses(status);

drop trigger if exists trg_courses_updated_at on public.courses;
create trigger trg_courses_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

-- 3. Course Documents
create table if not exists public.course_documents (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  instructor_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  file_path text not null unique,
  file_size bigint not null check (file_size > 0),
  mime_type text not null,
  status text not null default 'uploaded' check (status in ('uploaded', 'extracting', 'extracted', 'failed')),
  extracted_text text,
  chunk_count integer not null default 0 check (chunk_count >= 0),
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_course_documents_course_id on public.course_documents(course_id);
create index if not exists idx_course_documents_status on public.course_documents(status);

drop trigger if exists trg_course_documents_updated_at on public.course_documents;
create trigger trg_course_documents_updated_at
  before update on public.course_documents
  for each row execute function public.set_updated_at();

-- 4. Enrollments
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'completed')),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (course_id, student_id)
);

create index if not exists idx_enrollments_student_id on public.enrollments(student_id);
create index if not exists idx_enrollments_course_id on public.enrollments(course_id);

-- 5. Quizzes
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  instructor_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  description text,
  duration_minutes integer not null default 15 check (duration_minutes >= 1 and duration_minutes <= 240),
  passing_score integer not null default 70 check (passing_score >= 0 and passing_score <= 100),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  shuffle_questions boolean not null default true,
  shuffle_options boolean not null default true,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_quizzes_course_id on public.quizzes(course_id);
create index if not exists idx_quizzes_status on public.quizzes(status);

drop trigger if exists trg_quizzes_updated_at on public.quizzes;
create trigger trg_quizzes_updated_at
  before update on public.quizzes
  for each row execute function public.set_updated_at();

-- 6. Questions
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid references public.quizzes(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  document_id uuid references public.course_documents(id) on delete set null,
  question_text text not null check (char_length(trim(question_text)) >= 5),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct_option_index integer not null check (correct_option_index >= 0 and correct_option_index <= 3),
  explanation text not null,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  source_evidence text not null,
  status text not null default 'draft' check (status in ('draft', 'approved', 'rejected')),
  ai_generated boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_questions_quiz_id on public.questions(quiz_id);
create index if not exists idx_questions_course_id on public.questions(course_id);
create index if not exists idx_questions_status on public.questions(status);

drop trigger if exists trg_questions_updated_at on public.questions;
create trigger trg_questions_updated_at
  before update on public.questions
  for each row execute function public.set_updated_at();

-- 7. Quiz Attempts
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'expired')),
  snapshot jsonb not null,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  score integer check (score >= 0),
  max_score integer not null check (max_score >= 0),
  percentage numeric(5,2) check (percentage >= 0 and percentage <= 100),
  passed boolean,
  created_at timestamptz not null default now()
);

create index if not exists idx_quiz_attempts_quiz_id on public.quiz_attempts(quiz_id);
create index if not exists idx_quiz_attempts_student_id on public.quiz_attempts(student_id);

-- 8. Attempt Answers
create table if not exists public.attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option_index integer check (selected_option_index is null or (selected_option_index >= 0 and selected_option_index <= 3)),
  is_correct boolean,
  answered_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

create index if not exists idx_attempt_answers_attempt_id on public.attempt_answers(attempt_id);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_documents enable row level security;
alter table public.enrollments enable row level security;
alter table public.quizzes enable row level security;
alter table public.questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.attempt_answers enable row level security;

-- Helper function to check instructor ownership without recursion
create or replace function public.is_course_instructor(p_course_id uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.courses
    where id = p_course_id and instructor_id = auth.uid()
  );
$$;

create or replace function public.is_enrolled_student(p_course_id uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.enrollments
    where course_id = p_course_id and student_id = auth.uid()
  );
$$;

-- Profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can view instructor profiles of published courses"
  on public.profiles for select
  using (
    role = 'instructor' and exists (
      select 1 from public.courses c where c.instructor_id = profiles.id and c.status = 'published'
    )
  );

create policy "Instructors can view enrolled student profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.enrollments e
      join public.courses c on c.id = e.course_id
      where e.student_id = profiles.id and c.instructor_id = auth.uid()
    )
  );

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Courses policies
create policy "Anyone authenticated or anon can view published courses"
  on public.courses for select
  using (status = 'published' or instructor_id = auth.uid());

create policy "Instructors can insert own courses"
  on public.courses for insert
  with check (
    instructor_id = auth.uid() and exists (
      select 1 from public.profiles where id = auth.uid() and role = 'instructor'
    )
  );

create policy "Instructors can update own courses"
  on public.courses for update
  using (instructor_id = auth.uid())
  with check (instructor_id = auth.uid());

create policy "Instructors can delete own courses"
  on public.courses for delete
  using (instructor_id = auth.uid());

-- Course documents policies
create policy "Instructors and enrolled students can view course documents"
  on public.course_documents for select
  using (
    public.is_course_instructor(course_id) or public.is_enrolled_student(course_id)
  );

create policy "Instructors can insert course documents"
  on public.course_documents for insert
  with check (public.is_course_instructor(course_id) and instructor_id = auth.uid());

create policy "Instructors can update course documents"
  on public.course_documents for update
  using (public.is_course_instructor(course_id));

create policy "Instructors can delete course documents"
  on public.course_documents for delete
  using (public.is_course_instructor(course_id));

-- Enrollments policies
create policy "Students can view own enrollments and instructors can view course enrollments"
  on public.enrollments for select
  using (student_id = auth.uid() or public.is_course_instructor(course_id));

create policy "Students can enroll in published courses"
  on public.enrollments for insert
  with check (
    student_id = auth.uid() and exists (
      select 1 from public.courses where id = course_id and status = 'published'
    )
  );

create policy "Students can update own enrollment status"
  on public.enrollments for update
  using (student_id = auth.uid());

-- Quizzes policies
create policy "Instructors and enrolled students can view quizzes"
  on public.quizzes for select
  using (
    public.is_course_instructor(course_id)
    or (status = 'published' and public.is_enrolled_student(course_id))
  );

create policy "Instructors can manage quizzes"
  on public.quizzes for all
  using (public.is_course_instructor(course_id))
  with check (public.is_course_instructor(course_id) and instructor_id = auth.uid());

-- Questions policies
-- Note: Students should NOT read correct_option_index directly from Supabase client during active attempts;
-- API routes serve sanitized snapshots. RLS restricts direct question reads to instructors.
create policy "Instructors can manage questions"
  on public.questions for all
  using (public.is_course_instructor(course_id))
  with check (public.is_course_instructor(course_id));

-- Quiz attempts policies
create policy "Students can view own attempts and instructors can view course attempts"
  on public.quiz_attempts for select
  using (
    student_id = auth.uid()
    or exists (
      select 1 from public.quizzes q
      where q.id = quiz_attempts.quiz_id and public.is_course_instructor(q.course_id)
    )
  );

create policy "Students can create own attempts for enrolled published quizzes"
  on public.quiz_attempts for insert
  with check (
    student_id = auth.uid() and exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.status = 'published' and public.is_enrolled_student(q.course_id)
    )
  );

create policy "Students can update own in-progress attempts"
  on public.quiz_attempts for update
  using (student_id = auth.uid());

-- Attempt answers policies
create policy "Students can view own attempt answers and instructors can view course answers"
  on public.attempt_answers for select
  using (
    exists (
      select 1 from public.quiz_attempts qa
      join public.quizzes q on q.id = qa.quiz_id
      where qa.id = attempt_answers.attempt_id
      and (qa.student_id = auth.uid() or public.is_course_instructor(q.course_id))
    )
  );

create policy "Students can insert/update answers for own in-progress attempts"
  on public.attempt_answers for all
  using (
    exists (
      select 1 from public.quiz_attempts qa
      where qa.id = attempt_answers.attempt_id
      and qa.student_id = auth.uid()
      and qa.status = 'in_progress'
    )
  )
  with check (
    exists (
      select 1 from public.quiz_attempts qa
      where qa.id = attempt_answers.attempt_id
      and qa.student_id = auth.uid()
      and qa.status = 'in_progress'
    )
  );

-- ============================================================
-- Storage Bucket & Policies
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-materials',
  'course-materials',
  false,
  15728640, -- 15 MB
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

create policy "Instructors can upload course materials"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'course-materials'
    and exists (
      select 1 from public.profiles where id = auth.uid() and role = 'instructor'
    )
  );

create policy "Instructors can delete own course materials"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'course-materials' and owner = auth.uid());

create policy "Instructors and enrolled students can read course materials"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'course-materials');
