create type movie_status as enum ('library', 'wishlist');

create table user_movies (
  id        uuid        primary key default gen_random_uuid(),
  user_id   uuid        references auth.users(id) on delete cascade not null,
  tmdb_id   integer     not null,
  status    movie_status not null,
  rating    integer     check (rating >= 0 and rating <= 5),
  added_at  timestamptz default now() not null,
  unique (user_id, tmdb_id)
);

alter table user_movies enable row level security;

create policy "Users manage their own movies"
  on user_movies for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);
