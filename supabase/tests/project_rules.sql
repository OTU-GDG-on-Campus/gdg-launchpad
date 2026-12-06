-- Project rules the database must keep enforcing: no self-approval, one vote per student, edits send
-- approved projects back to review, counts cannot be forged, submissions are validated, and
-- cover images stay private until their project is approved. Run with supabase test db.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(45);

-- Fixtures: an author, another student, and an admin ------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data) values
  ('77777777-1111-4111-8111-111111111111', 'rules.author@ontariotechu.net', '{"provider":"email","providers":["email"]}', '{"full_name":"Rules Author"}'),
  ('77777777-2222-4222-8222-222222222222', 'rules.voter@ontariotechu.net', '{"provider":"email","providers":["email"]}', '{"full_name":"Rules Voter"}'),
  ('77777777-3333-4333-8333-333333333333', 'rules.admin@ontariotechu.net', '{"provider":"email","providers":["email"]}', '{"full_name":"Rules Admin"}');
update public.profiles set program = 'Computer Science', study_year = 'Year 2', registered_at = now()
where id in ('77777777-1111-4111-8111-111111111111', '77777777-2222-4222-8222-222222222222', '77777777-3333-4333-8333-333333333333');
alter table public.profiles disable trigger guard_profile_privileges;
update public.profiles set role = 'admin' where id = '77777777-3333-4333-8333-333333333333';
alter table public.profiles enable trigger guard_profile_privileges;

insert into public.projects (id, slug, title, summary, category, author_id, status) values
  ('77777777-a001-4001-8001-000000000001', 'rules-pending', 'Pending Project', 'A pending fixture for the rules tests.', 'Web App', '77777777-1111-4111-8111-111111111111', 'pending'),
  ('77777777-a002-4002-8002-000000000002', 'rules-pending-two', 'Second Pending', 'A second pending fixture for voting.', 'Web App', '77777777-1111-4111-8111-111111111111', 'pending'),
  ('77777777-a003-4003-8003-000000000003', 'rules-edit', 'Approved To Edit', 'An approved fixture the author will edit.', 'Web App', '77777777-1111-4111-8111-111111111111', 'approved'),
  ('77777777-a004-4004-8004-000000000004', 'rules-admin-edit', 'Approved Admin Edit', 'An approved fixture an admin will edit.', 'Web App', '77777777-1111-4111-8111-111111111111', 'approved'),
  ('77777777-a005-4005-8005-000000000005', 'rules-rejected', 'Rejected Project', 'A rejected fixture the author will fix.', 'Web App', '77777777-1111-4111-8111-111111111111', 'rejected'),
  ('77777777-a006-4006-8006-000000000006', 'rules-vote', 'Voting Project', 'An approved fixture for the voting tests.', 'Web App', '77777777-1111-4111-8111-111111111111', 'approved'),
  ('77777777-a007-4007-8007-000000000007', 'rules-counts', 'Counts Project', 'An approved fixture for count tampering.', 'Web App', '77777777-1111-4111-8111-111111111111', 'approved'),
  ('77777777-a008-4008-8008-000000000008', 'rules-cover-edit', 'Cover Edit Project', 'An approved fixture for cover changes.', 'Web App', '77777777-1111-4111-8111-111111111111', 'approved');

insert into public.projects (id, slug, title, summary, category, author_id, status, cover_image_path) values
  ('77777777-a009-4009-8009-000000000009', 'rules-cover-private', 'Cover Private Project', 'A pending fixture that owns a cover image.', 'Web App', '77777777-1111-4111-8111-111111111111', 'pending', '77777777-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000001.png');
insert into storage.objects (bucket_id, name) values
  ('project-covers', '77777777-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000001.png');

-- 1. Self-approval -----------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claim.sub', '77777777-1111-4111-8111-111111111111', true);

update public.projects set status = 'approved' where id = '77777777-a001-4001-8001-000000000001';
select is((select status::text from public.projects where id = '77777777-a001-4001-8001-000000000001'), 'pending', 'an author cannot approve their own project');

select throws_ok($$insert into public.projects (slug, title, summary, category, author_id, status) values ('rules-self-approved', 'Self Approved', 'Trying to publish without review.', 'Other', '77777777-1111-4111-8111-111111111111', 'approved')$$, '42501', 'new row violates row-level security policy for table "projects"', 'an author cannot insert an already approved project');
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id) values ('rules-forged-author', 'Forged Author', 'Trying to post as someone else.', 'Other', '77777777-2222-4222-8222-222222222222')$$, '42501', 'new row violates row-level security policy for table "projects"', 'an author cannot post a project as another student');
select lives_ok($$insert into public.projects (slug, title, summary, category, author_id) values ('rules-valid-submit', 'Valid Submission', 'A well formed submission from a student.', 'Web App', '77777777-1111-4111-8111-111111111111')$$, 'a student can submit a project');
select is((select status::text from public.projects where slug = 'rules-valid-submit'), 'pending', 'a new submission starts as pending');

-- 2. Counts cannot be written by the author ---------------------------------------------------

update public.projects set upvote_count = 999, comment_count = 999 where id = '77777777-a007-4007-8007-000000000007';
select is((select upvote_count from public.projects where id = '77777777-a007-4007-8007-000000000007'), 0, 'an author cannot write their own upvote count');
select is((select comment_count from public.projects where id = '77777777-a007-4007-8007-000000000007'), 0, 'an author cannot write their own comment count');
select is((select status::text from public.projects where id = '77777777-a007-4007-8007-000000000007'), 'approved', 'a rejected count write does not disturb an approved project');
insert into public.projects (slug, title, summary, category, author_id, upvote_count) values ('rules-count-insert', 'Count Insert', 'Starts with a forged vote count.', 'Other', '77777777-1111-4111-8111-111111111111', 500);
select is((select upvote_count from public.projects where slug = 'rules-count-insert'), 0, 'a new project starts with no votes whatever the request says');

-- 3. Edits send projects back to review ---------------------------------------------------------

update public.projects set title = 'Edited approved title' where id = '77777777-a003-4003-8003-000000000003';
select is((select status::text from public.projects where id = '77777777-a003-4003-8003-000000000003'), 'pending', 'editing an approved project sends it back to pending');

update public.projects set summary = 'A fixed summary after the rejection.' where id = '77777777-a005-4005-8005-000000000005';
select is((select status::text from public.projects where id = '77777777-a005-4005-8005-000000000005'), 'pending', 'editing a rejected project resubmits it as pending');

update public.projects set cover_image_path = '77777777-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000002.webp' where id = '77777777-a008-4008-8008-000000000008';
select is((select status::text from public.projects where id = '77777777-a008-4008-8008-000000000008'), 'pending', 'changing a cover image sends an approved project back to pending');

update public.projects set cover_image_path = null where id = '77777777-a008-4008-8008-000000000008';
select is((select cover_image_path from public.projects where id = '77777777-a008-4008-8008-000000000008'), null, 'an author can remove the cover image from their project');
select is((select status::text from public.projects where id = '77777777-a008-4008-8008-000000000008'), 'pending', 'removing a cover image keeps the project in review');
select throws_ok($$update public.projects set author_id = '77777777-2222-4222-8222-222222222222' where id = '77777777-a008-4008-8008-000000000008'$$, '42501', 'new row violates row-level security policy for table "projects"', 'an author cannot hand their project to another student');

update public.projects set title = 'Retitled pending project' where id = '77777777-a001-4001-8001-000000000001';
select is((select status::text from public.projects where id = '77777777-a001-4001-8001-000000000001'), 'pending', 'editing a pending project leaves it pending');

select set_config('request.jwt.claim.sub', '77777777-2222-4222-8222-222222222222', true);
select is_empty($$update public.projects set title = 'Hijacked title' where id = '77777777-a004-4004-8004-000000000004' returning id$$, 'another student cannot edit a project');

select set_config('request.jwt.claim.sub', '77777777-3333-4333-8333-333333333333', true);
update public.projects set title = 'Admin corrected title' where id = '77777777-a004-4004-8004-000000000004';
select is((select status::text from public.projects where id = '77777777-a004-4004-8004-000000000004'), 'approved', 'an admin edit leaves an approved project approved');
update public.projects set status = 'approved' where id = '77777777-a001-4001-8001-000000000001';
select is((select status::text from public.projects where id = '77777777-a001-4001-8001-000000000001'), 'approved', 'an admin can approve a pending project');

-- 4. One vote per student -----------------------------------------------------------------------

select set_config('request.jwt.claim.sub', '77777777-2222-4222-8222-222222222222', true);
select lives_ok($$insert into public.upvotes (user_id, project_id) values ('77777777-2222-4222-8222-222222222222', '77777777-a006-4006-8006-000000000006')$$, 'a student can upvote an approved project');
select throws_ok($$insert into public.upvotes (user_id, project_id) values ('77777777-2222-4222-8222-222222222222', '77777777-a006-4006-8006-000000000006')$$, '23505', 'duplicate key value violates unique constraint "upvotes_pkey"', 'a student cannot upvote the same project twice');
select is((select upvote_count from public.projects where id = '77777777-a006-4006-8006-000000000006'), 1, 'two vote attempts count once');
select throws_ok($$insert into public.upvotes (user_id, project_id) values ('77777777-2222-4222-8222-222222222222', '77777777-a002-4002-8002-000000000002')$$, '42501', 'new row violates row-level security policy for table "upvotes"', 'a student cannot upvote a project that is not approved');
select throws_ok($$insert into public.upvotes (user_id, project_id) values ('77777777-1111-4111-8111-111111111111', '77777777-a006-4006-8006-000000000006')$$, '42501', 'new row violates row-level security policy for table "upvotes"', 'a student cannot vote on behalf of someone else');
delete from public.upvotes where user_id = '77777777-2222-4222-8222-222222222222' and project_id = '77777777-a006-4006-8006-000000000006';
select is((select upvote_count from public.projects where id = '77777777-a006-4006-8006-000000000006'), 0, 'removing a vote lowers the count');
select lives_ok($$insert into public.upvotes (user_id, project_id) values ('77777777-2222-4222-8222-222222222222', '77777777-a006-4006-8006-000000000006')$$, 'a student can vote again after removing their vote');

-- 5. The database validates every submission ----------------------------------------------------

select set_config('request.jwt.claim.sub', '77777777-1111-4111-8111-111111111111', true);
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id, repo_url) values ('rules-bad-repo', 'Bad Repo Link', 'A repository link that is not http.', 'Other', '77777777-1111-4111-8111-111111111111', 'javascript:alert(1)')$$, '23514', 'new row for relation "projects" violates check constraint "projects_repo_url_valid"', 'a repository link must be http or https');
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id, live_url) values ('rules-bad-live', 'Bad Live Link', 'A live link that is not http or https.', 'Other', '77777777-1111-4111-8111-111111111111', 'ftp://example.com/demo')$$, '23514', 'new row for relation "projects" violates check constraint "projects_live_url_valid"', 'a live link must be http or https');
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id, tags) values ('rules-many-tags', 'Too Many Tags', 'A project with more tags than allowed.', 'Other', '77777777-1111-4111-8111-111111111111', array['a','b','c','d','e','f','g','h','i'])$$, '23514', 'new row for relation "projects" violates check constraint "projects_tags_valid"', 'a project cannot have more than eight tags');
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id, tags) values ('rules-long-tag', 'Long Tag Project', 'A project with a tag that is too long.', 'Other', '77777777-1111-4111-8111-111111111111', array[repeat('x', 31)])$$, '23514', 'new row for relation "projects" violates check constraint "projects_tags_valid"', 'a tag cannot be longer than thirty characters');
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id, description) values ('rules-long-description', 'Long Description', 'A project with a description past the limit.', 'Other', '77777777-1111-4111-8111-111111111111', repeat('x', 5001))$$, '23514', 'new row for relation "projects" violates check constraint "projects_description_length"', 'a description cannot pass 5000 characters');
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id) values ('Bad Slug!', 'Bad Slug Project', 'A project with a slug that is not url safe.', 'Other', '77777777-1111-4111-8111-111111111111')$$, '23514', 'new row for relation "projects" violates check constraint "projects_slug_format"', 'a slug must be lowercase and url safe');
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id) values ('rules-blank-title', '   ', 'A project whose title is only spaces.', 'Other', '77777777-1111-4111-8111-111111111111')$$, '23514', 'new row for relation "projects" violates check constraint "projects_title_not_blank"', 'a title cannot be only spaces');
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id, cover_image_path) values ('rules-bad-cover', 'Bad Cover Path', 'A cover path that is not in the expected form.', 'Other', '77777777-1111-4111-8111-111111111111', 'evil.jpg')$$, '23514', 'new row for relation "projects" violates check constraint "projects_cover_path_valid"', 'a cover path must follow the upload format');
select throws_ok($$insert into public.projects (slug, title, summary, category, author_id, cover_image_path) values ('rules-stolen-cover', 'Stolen Cover Image', 'A cover from another student upload folder.', 'Other', '77777777-1111-4111-8111-111111111111', '77777777-2222-4222-8222-222222222222/aaaaaaaa-0000-4000-8000-000000000003.png')$$, '23514', 'A cover image must be uploaded by the project author', 'a cover image must come from the author folder');
select lives_ok($$insert into public.projects (slug, title, summary, category, author_id, tags, repo_url, live_url, cover_image_path) values ('rules-full-submit', 'Full Submission', 'Every optional field filled in correctly.', 'AI/ML', '77777777-1111-4111-8111-111111111111', array['React','Supabase'], 'https://github.com/example/full', 'https://example.com/demo', '77777777-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000004.jpg')$$, 'a fully filled submission is accepted');

-- 6. Cover image storage ----------------------------------------------------------------------

reset role;
select is((select count(*) from storage.buckets where id = 'project-covers' and not public), 1::bigint, 'the cover bucket is private');
select is((select file_size_limit from storage.buckets where id = 'project-covers'), 5242880::bigint, 'the cover bucket enforces 5 MB');
select is((select allowed_mime_types from storage.buckets where id = 'project-covers'), array['image/jpeg', 'image/png', 'image/webp'], 'the cover bucket accepts only JPEG, PNG, and WebP');

set local role authenticated;
select set_config('request.jwt.claim.sub', '77777777-1111-4111-8111-111111111111', true);
select lives_ok($$insert into storage.objects (bucket_id, name) values ('project-covers', '77777777-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000005.png')$$, 'a student can upload into their own cover folder');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('project-covers', '77777777-2222-4222-8222-222222222222/aaaaaaaa-0000-4000-8000-000000000006.png')$$, '42501', 'new row violates row-level security policy for table "objects"', 'a student cannot upload into another student folder');
select is((select count(*) from storage.objects where name = '77777777-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000001.png'), 1::bigint, 'the owner can read a cover that is still pending');

reset role;
set local role anon;
select is((select count(*) from storage.objects where name = '77777777-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000001.png'), 0::bigint, 'visitors cannot read the cover of a pending project');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '77777777-3333-4333-8333-333333333333', true);
select is((select count(*) from storage.objects where name = '77777777-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000001.png'), 1::bigint, 'an admin can read a pending cover to review it');

reset role;
-- The admin's claim set above is still active, so this approval is an admin decision and sticks.
update public.projects set status = 'approved' where id = '77777777-a009-4009-8009-000000000009';
set local role anon;
select is((select count(*) from storage.objects where name = '77777777-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000001.png'), 1::bigint, 'visitors can read the cover once the project is approved');
reset role;

select * from finish();
rollback;
