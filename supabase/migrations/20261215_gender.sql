-- Optional gender on profiles (shown on Discover cards).
alter table profiles add column if not exists gender text check (gender in ('male', 'female', 'diverse'));
