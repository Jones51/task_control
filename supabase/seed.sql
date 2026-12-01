-- T2 · Fictitious demo data for Lumen Works (product team).
-- Everything here is invented. Deadlines are relative to current_date, so the
-- demo always shows overdue, due-this-week, later and undated tasks.
-- Loaded by `supabase db reset` (after the migrations). Runs as postgres, so RLS
-- does not apply. Assumes an empty tasks/members/projects set (plain inserts).

-- ── Members ─────────────────────────────────────────────────────────────────
-- user_id stays null: nobody is linked to an auth user in the demo.

insert into public.members (name, email) values
  ('Priya Raman',    'priya.raman@lumenworks.example'),
  ('Tomas Herrera',  'tomas.herrera@lumenworks.example'),
  ('Mei Lin Chen',   'mei.lin.chen@lumenworks.example'),
  ('Olu Adebayo',    'olu.adebayo@lumenworks.example'),
  ('Sofia Lindqvist','sofia.lindqvist@lumenworks.example'),
  ('Ravi Sundaram',  'ravi.sundaram@lumenworks.example'),
  ('Hannah Brooks',  'hannah.brooks@lumenworks.example'),
  ('Diego Morales',  'diego.morales@lumenworks.example');

-- ── Projects ────────────────────────────────────────────────────────────────

insert into public.projects (name) values
  ('Mobile App'),
  ('Website'),
  ('Onboarding'),
  ('Data Platform'),
  ('Customer Support');

-- ── Tasks and assignees ─────────────────────────────────────────────────────
-- One statement: the VALUES list is inserted into tasks (statuses and projects
-- are looked up by name), then each task gets its assignees, matched by the
-- first name in the member email (priya.raman@ -> 'priya').
--
-- Buckets (open = status is not Done):
--   overdue      rows 1-10   deadline before today
--   due in 7 d   rows 11-20  today to +7 days
--   later        rows 21-35  more than a week out
--   undated      rows 36-43  no deadline (several with no status or priority)
--   done         rows 44-53  mostly past deadlines
-- Priya Raman is overloaded: 9 open tasks, all in Mobile App, 4 overdue.
-- Hannah Brooks has mostly completed work: 7 of her 8 tasks are Done.

with input (title, details, project, status, priority, flag_color, deadline, link, assignees) as (values
  -- overdue
  ('Add offline mode to task list', 'Cache the last synced list so it stays readable without network.', 'Mobile App', 'In Progress', 1, '#EF4444', current_date - 12, null, array['priya']),
  ('Fix crash when opening attachments on Android 14', 'Reproduced on a Pixel 8 when the picker returns content URIs.', 'Mobile App', 'In Progress', 1, '#EF4444', current_date - 5, 'https://example.com/issues/812', array['priya']),
  ('Rework push notification permission prompt', null, 'Mobile App', 'To Do', 2, '#F59E0B', current_date - 9, null, array['priya', 'mei']),
  ('Replace legacy map SDK on tracking screen', 'The vendor has not confirmed the date for the new SDK.', 'Mobile App', 'Blocked', 2, '#8B5CF6', current_date - 20, 'https://example.com/vendors/maps-sdk', array['priya']),
  ('Update pricing table in onboarding flow', 'Waiting for the final currency list from finance.', 'Onboarding', 'Blocked', 2, '#8B5CF6', current_date - 18, null, array['olu', 'sofia']),
  ('Write migration guide for v3 API', null, 'Data Platform', 'To Do', null, null, current_date - 22, null, array['ravi']),
  ('Set up staging database snapshots', null, 'Data Platform', 'In Progress', 1, '#3B82F6', current_date - 7, null, array['ravi', 'diego']),
  ('Audit cookie banner copy', null, 'Website', 'To Do', 3, null, current_date - 27, null, array['tomas']),
  ('Triage support email backlog from March', 'About 340 threads, many of them duplicates.', 'Customer Support', 'To Do', 2, '#10B981', current_date - 33, null, array['sofia']),
  ('Handle refund escalation queue', null, 'Customer Support', 'In Progress', 1, '#EF4444', current_date - 2, null, array['sofia', 'tomas']),
  -- due within 7 days
  ('Ship onboarding checklist empty state', null, 'Onboarding', 'In Progress', 2, '#10B981', current_date, null, array['olu']),
  ('Publish Q4 release notes page', null, 'Website', 'To Do', 3, '#3B82F6', current_date + 1, null, array['mei']),
  ('Fix duplicate events in analytics pipeline', 'Collector retries create double counts for mobile sessions.', 'Data Platform', 'In Progress', 1, '#EF4444', current_date + 2, null, array['diego']),
  ('Review accessibility findings for signup form', null, 'Onboarding', 'To Do', 1, '#F59E0B', current_date + 3, null, array['sofia']),
  ('Prepare offline sync load test', null, 'Mobile App', 'To Do', 2, '#3B82F6', current_date + 4, null, array['priya']),
  ('Translate help center articles to Portuguese', null, 'Customer Support', 'To Do', 3, null, current_date + 5, null, array['tomas']),
  ('Set up SSO for the internal admin panel', 'Blocked until the identity provider tenant is provisioned.', 'Data Platform', 'Blocked', 2, '#8B5CF6', current_date + 6, null, array['ravi']),
  ('Draft launch email for the new onboarding', null, 'Onboarding', 'To Do', null, '#10B981', current_date + 7, null, array['olu']),
  ('Confirm webhook retry policy with partner', null, 'Data Platform', 'In Progress', 3, null, current_date + 1, null, array['diego']),
  ('Tune image compression on product pages', null, 'Website', 'In Progress', 2, '#F59E0B', current_date + 6, null, array['mei']),
  -- later
  ('Design empty states for the mobile dashboard', null, 'Mobile App', 'To Do', 3, '#8B5CF6', current_date + 14, null, array['priya']),
  ('Migrate pricing page to new CMS', 'Migration plan is in the linked document.', 'Website', 'To Do', 2, '#3B82F6', current_date + 21, 'https://example.com/cms/pricing-migration', array['mei', 'tomas']),
  ('Add SAML SSO for enterprise accounts', null, 'Data Platform', 'To Do', 1, '#EF4444', current_date + 30, null, array['ravi']),
  ('Build onboarding email series', null, 'Onboarding', 'To Do', 2, '#10B981', current_date + 18, null, array['olu']),
  ('Evaluate a new push provider for mobile', null, 'Mobile App', 'To Do', 3, null, current_date + 25, null, array['priya']),
  ('Redesign website footer and sitemap', null, 'Website', 'To Do', 3, '#F59E0B', current_date + 40, null, array['mei']),
  ('Write data retention policy', 'Needs legal review before it is published.', 'Data Platform', 'To Do', 2, '#3B82F6', current_date + 45, 'https://example.com/policies/retention', array['diego']),
  ('Add in-app chat widget for support', null, 'Customer Support', 'To Do', 2, '#10B981', current_date + 28, null, array['sofia']),
  ('Localize onboarding for Spanish and German', null, 'Onboarding', 'To Do', 3, null, current_date + 35, null, array['olu']),
  ('Implement dark mode for the mobile app', null, 'Mobile App', 'To Do', 3, '#8B5CF6', current_date + 50, null, array['priya', 'mei']),
  ('Set up data quality alerts for dbt models', null, 'Data Platform', 'To Do', 2, '#F59E0B', current_date + 12, null, array['ravi', 'diego']),
  ('Write help article on password resets', null, 'Customer Support', 'To Do', 3, '#10B981', current_date + 14, null, array['tomas']),
  ('Measure onboarding drop-off by step', 'Event names still need agreeing with the analytics team.', 'Onboarding', 'To Do', 1, '#3B82F6', current_date + 16, null, array['sofia']),
  ('Add tablet layout to the blog', null, 'Website', 'To Do', 3, null, current_date + 55, null, array['mei']),
  ('Spike on background sync battery impact', null, 'Mobile App', 'To Do', 3, null, current_date + 20, null, array['priya']),
  -- undated (under-defined: several have no status, priority or flag)
  ('Investigate slow cold start on Android', null, 'Mobile App', null, null, null, null, null, array['olu', 'mei']),
  ('Decide on analytics vendor for the website', null, 'Website', null, null, null, null, null, array['tomas']),
  ('Clarify ownership of the customer data export', null, 'Data Platform', 'To Do', null, null, null, null, array['ravi', 'diego']),
  ('Sort out legacy support macros', null, 'Customer Support', null, 3, null, null, null, array['sofia']),
  ('Add tooltips to dashboard charts', null, 'Website', 'In Progress', 3, '#10B981', null, null, array['mei']),
  ('Write contributor guide for the design system', null, 'Website', 'To Do', 3, null, null, null, array['hannah']),
  ('Explore alternatives to the current cron scheduler', null, 'Data Platform', null, 2, null, null, null, array['diego']),
  ('Add screen reader labels to onboarding steps', null, 'Onboarding', 'To Do', 2, null, null, null, array['sofia', 'olu']),
  -- done (mostly past deadlines)
  ('Ship biometric login on iOS', null, 'Mobile App', 'Done', 1, '#10B981', current_date - 40, null, array['priya']),
  ('Migrate blog to new static generator', null, 'Website', 'Done', 2, '#3B82F6', current_date - 30, null, array['hannah', 'mei']),
  ('Publish onboarding welcome tour v2', null, 'Onboarding', 'Done', 2, '#10B981', current_date - 25, null, array['hannah']),
  ('Backfill event schema for 2025 data', null, 'Data Platform', 'Done', 1, '#3B82F6', current_date - 20, null, array['ravi']),
  ('Set up macros for billing questions', null, 'Customer Support', 'Done', 3, null, current_date - 14, null, array['hannah']),
  ('Fix broken links in pricing FAQ', null, 'Website', 'Done', 3, null, current_date - 10, null, array['hannah']),
  ('Localize signup emails for Brazil', null, 'Onboarding', 'Done', 2, null, current_date - 8, null, array['hannah', 'olu']),
  ('Document the nightly export job', null, 'Data Platform', 'Done', 3, '#8B5CF6', current_date - 3, null, array['diego']),
  ('Add CSV export to task reports', null, 'Data Platform', 'Done', 2, '#F59E0B', current_date + 2, null, array['hannah']),
  ('Update app store screenshots', null, 'Mobile App', 'Done', 3, null, current_date + 1, null, array['hannah'])
),
inserted as (
  insert into public.tasks (title, details, project_id, status_id, priority, flag_color, deadline, link)
  select i.title, i.details, p.id, s.id, i.priority, i.flag_color, i.deadline, i.link
    from input i
    left join public.projects p on p.name = i.project
    left join public.statuses s on s.name = i.status
  returning id, title
)
insert into public.task_assignees (task_id, member_id)
select distinct ins.id, m.id
  from inserted ins
  join input i on i.title = ins.title
  cross join lateral unnest(i.assignees) as a (first_name)
  join public.members m on split_part(m.email, '.', 1) = a.first_name;
