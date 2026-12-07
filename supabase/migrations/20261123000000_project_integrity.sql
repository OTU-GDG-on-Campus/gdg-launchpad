-- Project integrity. The submission form validates in the browser, but a browser can be bypassed,
-- so every rule that matters is repeated here. This migration also sends edited projects back to
-- review, and stops authors writing their own vote and comment counts.

-- Validation helpers ------------------------------------------------------------------------

create function public.valid_http_url(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select char_length(value) <= 2048
    and value ~ '^https?://[A-Za-z0-9.-]+[.][A-Za-z0-9-]+(:[0-9]{1,5})?([/?#][^[:space:]]*)?$';
$$;

-- At most eight tags, each between one and thirty characters once trimmed.
create function public.valid_project_tags(tags text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select cardinality(tags) <= 8
    and not exists (
      select 1 from pg_catalog.unnest(tags) as tag
      where tag is null or char_length(btrim(tag)) not between 1 and 30
    );
$$;

-- The cover image is stored as a path, never a URL. The first folder is the owner's user id, which
-- is what the storage policies check, and the trigger below ties it to the project's author.
alter table public.projects
  add column cover_image_path text;

alter table public.projects
  add constraint projects_slug_format
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  add constraint projects_title_not_blank check (char_length(btrim(title)) >= 3),
  add constraint projects_summary_not_blank check (char_length(btrim(summary)) >= 10),
  add constraint projects_description_length check (char_length(description) <= 5000),
  add constraint projects_tags_valid check (public.valid_project_tags(tags)),
  add constraint projects_repo_url_valid check (repo_url is null or public.valid_http_url(repo_url)),
  add constraint projects_live_url_valid check (live_url is null or public.valid_http_url(live_url)),
  add constraint projects_cover_url_valid
    check (cover_image_url is null or public.valid_http_url(cover_image_url)),
  add constraint projects_cover_path_valid
    check (
      cover_image_path is null
      or cover_image_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
    );

-- Edits and moderation ----------------------------------------------------------------------

-- Replaces the version from the initial schema. A student cannot change the status, so an edit
-- cannot approve itself. Editing anything a visitor sees sends an approved or rejected project
-- back to pending, so approved content never changes without another review. Admin edits are the
-- review, so they stay as they are.
--
-- pg_trigger_depth() is 1 for an update the student sent, and 2 or more when another trigger made
-- the update. That lets the vote and comment count triggers keep working while the author cannot
-- write the counts directly.
create or replace function public.guard_project_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  new.status := old.status;

  if pg_trigger_depth() = 1 then
    new.upvote_count := old.upvote_count;
    new.comment_count := old.comment_count;
  end if;

  if old.status in ('approved', 'rejected') and (
    new.slug, new.title, new.summary, new.description, new.category, new.tags,
    new.repo_url, new.live_url, new.cover_image_url, new.cover_image_path,
    new.screenshot_urls, new.open_to_contributions, new.sprint_id
  ) is distinct from (
    old.slug, old.title, old.summary, old.description, old.category, old.tags,
    old.repo_url, old.live_url, old.cover_image_url, old.cover_image_path,
    old.screenshot_urls, old.open_to_contributions, old.sprint_id
  ) then
    new.status := 'pending';
  end if;

  return new;
end;
$$;

-- A new project starts with no votes or comments, whatever the request says.
create function public.guard_project_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() and pg_trigger_depth() = 1 then
    new.upvote_count := 0;
    new.comment_count := 0;
  end if;

  return new;
end;
$$;

create trigger guard_project_insert
before insert on public.projects
for each row execute function public.guard_project_insert();

-- A cover image must sit in the folder of the project's own author, so nobody can attach an
-- image from someone else's upload folder.
create function public.guard_project_cover_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.cover_image_path is not null
     and split_part(new.cover_image_path, '/', 1) <> new.author_id::text then
    raise exception 'A cover image must be uploaded by the project author'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger guard_project_cover_owner
before insert or update on public.projects
for each row execute function public.guard_project_cover_owner();
