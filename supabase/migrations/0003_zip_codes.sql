-- Only people with a ZIP code in Stark County, Ohio or a neighboring county
-- (Summit, Portage, Mahoning, Columbiana, Carroll, Tuscarawas, Holmes,
-- Wayne) can sign up. Run once in Supabase: SQL Editor -> New query ->
-- paste -> Run (after 0001 and 0002). It is safe to run again.
--
-- To allow another ZIP later:
--   insert into public.allowed_zip_codes values ('44XXX', 'County', 'City');

create table if not exists public.allowed_zip_codes (
  zip text primary key check (zip ~ '^\d{5}$'),
  county text not null,
  city text not null
);

alter table public.allowed_zip_codes enable row level security;

drop policy if exists "Allowed ZIP codes are public" on public.allowed_zip_codes;
create policy "Allowed ZIP codes are public" on public.allowed_zip_codes
  for select using (true);

-- From the GeoNames US postal code list and the Census ZIP-to-county file.
insert into public.allowed_zip_codes (zip, county, city) values
  ('43006', 'Holmes', 'Brinkhaven'),
  ('43804', 'Tuscarawas', 'Baltic'),
  ('43832', 'Tuscarawas', 'Newcomerstown'),
  ('43837', 'Tuscarawas', 'Port Washington'),
  ('43840', 'Tuscarawas', 'Stone Creek'),
  ('43920', 'Columbiana', 'East Liverpool'),
  ('43945', 'Columbiana', 'Salineville'),
  ('43962', 'Columbiana', 'Summitville'),
  ('43968', 'Columbiana', 'Wellsville'),
  ('44056', 'Summit', 'Macedonia'),
  ('44067', 'Summit', 'Northfield'),
  ('44087', 'Summit', 'Twinsburg'),
  ('44201', 'Portage', 'Atwater'),
  ('44202', 'Portage', 'Aurora'),
  ('44203', 'Summit', 'Barberton'),
  ('44210', 'Summit', 'Bath'),
  ('44211', 'Portage', 'Brady Lake'),
  ('44214', 'Wayne', 'Burbank'),
  ('44216', 'Summit', 'Clinton'),
  ('44217', 'Wayne', 'Creston'),
  ('44221', 'Summit', 'Cuyahoga Falls'),
  ('44222', 'Summit', 'Cuyahoga Falls'),
  ('44223', 'Summit', 'Cuyahoga Falls'),
  ('44224', 'Summit', 'Stow'),
  ('44230', 'Wayne', 'Doylestown'),
  ('44231', 'Portage', 'Garrettsville'),
  ('44232', 'Summit', 'Green'),
  ('44234', 'Portage', 'Hiram'),
  ('44236', 'Summit', 'Hudson'),
  ('44237', 'Summit', 'Hudson'),
  ('44240', 'Portage', 'Kent'),
  ('44241', 'Portage', 'Streetsboro'),
  ('44242', 'Portage', 'Kent'),
  ('44243', 'Portage', 'Kent'),
  ('44250', 'Summit', 'Lakemore'),
  ('44255', 'Portage', 'Mantua'),
  ('44260', 'Summit', 'Mogadore'),
  ('44262', 'Summit', 'Munroe Falls'),
  ('44264', 'Summit', 'Peninsula'),
  ('44265', 'Portage', 'Randolph'),
  ('44266', 'Portage', 'Ravenna'),
  ('44270', 'Wayne', 'Rittman'),
  ('44272', 'Portage', 'Rootstown'),
  ('44276', 'Wayne', 'Sterling'),
  ('44278', 'Summit', 'Tallmadge'),
  ('44285', 'Portage', 'Wayland'),
  ('44286', 'Summit', 'Richfield'),
  ('44287', 'Wayne', 'West Salem'),
  ('44288', 'Portage', 'Windham'),
  ('44301', 'Summit', 'Akron'),
  ('44302', 'Summit', 'Akron'),
  ('44303', 'Summit', 'Akron'),
  ('44304', 'Summit', 'Akron'),
  ('44305', 'Summit', 'Akron'),
  ('44306', 'Summit', 'Akron'),
  ('44307', 'Summit', 'Akron'),
  ('44308', 'Summit', 'Akron'),
  ('44309', 'Summit', 'Akron'),
  ('44310', 'Summit', 'Akron'),
  ('44311', 'Summit', 'Akron'),
  ('44312', 'Summit', 'Akron'),
  ('44313', 'Summit', 'Akron'),
  ('44314', 'Summit', 'Akron'),
  ('44315', 'Summit', 'Akron'),
  ('44316', 'Summit', 'Akron'),
  ('44317', 'Summit', 'Akron'),
  ('44319', 'Summit', 'Akron'),
  ('44320', 'Summit', 'Akron'),
  ('44321', 'Summit', 'Akron'),
  ('44322', 'Summit', 'Akron'),
  ('44325', 'Summit', 'Akron'),
  ('44326', 'Summit', 'Akron'),
  ('44328', 'Summit', 'Akron'),
  ('44333', 'Summit', 'Akron'),
  ('44334', 'Summit', 'Fairlawn'),
  ('44372', 'Summit', 'Akron'),
  ('44396', 'Summit', 'Akron'),
  ('44398', 'Summit', 'Akron'),
  ('44401', 'Mahoning', 'Berlin Center'),
  ('44405', 'Mahoning', 'Campbell'),
  ('44406', 'Mahoning', 'Canfield'),
  ('44408', 'Columbiana', 'Columbiana'),
  ('44411', 'Portage', 'Deerfield'),
  ('44412', 'Portage', 'Diamond'),
  ('44413', 'Columbiana', 'East Palestine'),
  ('44415', 'Columbiana', 'Elkton'),
  ('44416', 'Mahoning', 'Ellsworth'),
  ('44422', 'Mahoning', 'Greenford'),
  ('44423', 'Columbiana', 'Hanoverton'),
  ('44427', 'Columbiana', 'Kensington'),
  ('44429', 'Mahoning', 'Lake Milton'),
  ('44431', 'Columbiana', 'Leetonia'),
  ('44432', 'Columbiana', 'Lisbon'),
  ('44436', 'Mahoning', 'Lowellville'),
  ('44441', 'Columbiana', 'Negley'),
  ('44442', 'Mahoning', 'New Middletown'),
  ('44443', 'Mahoning', 'New Springfield'),
  ('44445', 'Columbiana', 'New Waterford'),
  ('44449', 'Mahoning', 'North Benton'),
  ('44451', 'Mahoning', 'North Jackson'),
  ('44452', 'Mahoning', 'North Lima'),
  ('44454', 'Mahoning', 'Petersburg'),
  ('44455', 'Columbiana', 'Rogers'),
  ('44460', 'Columbiana', 'Salem'),
  ('44471', 'Mahoning', 'Struthers'),
  ('44490', 'Columbiana', 'Washingtonville'),
  ('44492', 'Columbiana', 'West Point'),
  ('44493', 'Columbiana', 'Winona'),
  ('44501', 'Mahoning', 'Youngstown'),
  ('44502', 'Mahoning', 'Youngstown'),
  ('44503', 'Mahoning', 'Youngstown'),
  ('44504', 'Mahoning', 'Youngstown'),
  ('44505', 'Mahoning', 'Youngstown'),
  ('44506', 'Mahoning', 'Youngstown'),
  ('44507', 'Mahoning', 'Youngstown'),
  ('44509', 'Mahoning', 'Youngstown'),
  ('44510', 'Mahoning', 'Youngstown'),
  ('44511', 'Mahoning', 'Youngstown'),
  ('44512', 'Mahoning', 'Youngstown'),
  ('44513', 'Mahoning', 'Youngstown'),
  ('44514', 'Mahoning', 'Youngstown'),
  ('44515', 'Mahoning', 'Youngstown'),
  ('44555', 'Mahoning', 'Youngstown'),
  ('44601', 'Stark', 'Alliance'),
  ('44606', 'Wayne', 'Apple Creek'),
  ('44607', 'Carroll', 'Augusta'),
  ('44608', 'Stark', 'Beach City'),
  ('44609', 'Mahoning', 'Beloit'),
  ('44610', 'Holmes', 'Berlin'),
  ('44611', 'Holmes', 'Big Prairie'),
  ('44612', 'Tuscarawas', 'Bolivar'),
  ('44613', 'Stark', 'Brewster'),
  ('44614', 'Stark', 'Canal Fulton'),
  ('44615', 'Carroll', 'Carrollton'),
  ('44617', 'Holmes', 'Charm'),
  ('44618', 'Wayne', 'Dalton'),
  ('44619', 'Mahoning', 'Damascus'),
  ('44620', 'Carroll', 'Dellroy'),
  ('44621', 'Tuscarawas', 'Dennison'),
  ('44622', 'Tuscarawas', 'Dover'),
  ('44624', 'Tuscarawas', 'Dundee'),
  ('44625', 'Columbiana', 'East Rochester'),
  ('44626', 'Stark', 'East Sparta'),
  ('44627', 'Wayne', 'Fredericksburg'),
  ('44628', 'Holmes', 'Glenmont'),
  ('44629', 'Tuscarawas', 'Gnadenhutten'),
  ('44630', 'Stark', 'Greentown'),
  ('44632', 'Stark', 'Hartville'),
  ('44633', 'Holmes', 'Holmesville'),
  ('44634', 'Columbiana', 'Homeworth'),
  ('44636', 'Wayne', 'Kidron'),
  ('44637', 'Holmes', 'Killbuck'),
  ('44638', 'Holmes', 'Lakeville'),
  ('44639', 'Carroll', 'Leesville'),
  ('44640', 'Stark', 'Limaville'),
  ('44641', 'Stark', 'Louisville'),
  ('44643', 'Stark', 'Magnolia'),
  ('44644', 'Carroll', 'Malvern'),
  ('44645', 'Wayne', 'Marshallville'),
  ('44646', 'Stark', 'Massillon'),
  ('44647', 'Stark', 'Massillon'),
  ('44648', 'Stark', 'Massillon'),
  ('44650', 'Stark', 'Maximo'),
  ('44651', 'Carroll', 'Mechanicstown'),
  ('44652', 'Stark', 'Middlebranch'),
  ('44653', 'Tuscarawas', 'Midvale'),
  ('44654', 'Holmes', 'Millersburg'),
  ('44656', 'Tuscarawas', 'Mineral City'),
  ('44657', 'Stark', 'Minerva'),
  ('44659', 'Wayne', 'Mount Eaton'),
  ('44660', 'Holmes', 'Mount Hope'),
  ('44661', 'Holmes', 'Nashville'),
  ('44662', 'Stark', 'Navarre'),
  ('44663', 'Tuscarawas', 'New Philadelphia'),
  ('44665', 'Columbiana', 'North Georgetown'),
  ('44666', 'Stark', 'North Lawrence'),
  ('44667', 'Wayne', 'Orrville'),
  ('44669', 'Stark', 'Paris'),
  ('44670', 'Stark', 'Robertsville'),
  ('44671', 'Tuscarawas', 'Sandyville'),
  ('44672', 'Mahoning', 'Sebring'),
  ('44675', 'Carroll', 'Sherrodsville'),
  ('44676', 'Wayne', 'Shreve'),
  ('44677', 'Wayne', 'Smithville'),
  ('44678', 'Tuscarawas', 'Somerdale'),
  ('44679', 'Tuscarawas', 'Stillwater'),
  ('44680', 'Tuscarawas', 'Strasburg'),
  ('44681', 'Tuscarawas', 'Sugarcreek'),
  ('44682', 'Tuscarawas', 'Tuscarawas'),
  ('44683', 'Tuscarawas', 'Uhrichsville'),
  ('44685', 'Summit', 'Uniontown'),
  ('44687', 'Holmes', 'Walnut Creek'),
  ('44688', 'Stark', 'Waynesburg'),
  ('44689', 'Stark', 'Wilmot'),
  ('44690', 'Holmes', 'Winesburg'),
  ('44691', 'Wayne', 'Wooster'),
  ('44695', 'Carroll', 'Bowerston'),
  ('44697', 'Tuscarawas', 'Zoar'),
  ('44701', 'Stark', 'Canton'),
  ('44702', 'Stark', 'Canton'),
  ('44703', 'Stark', 'Canton'),
  ('44704', 'Stark', 'Canton'),
  ('44705', 'Stark', 'Canton'),
  ('44706', 'Stark', 'Canton'),
  ('44707', 'Stark', 'Canton'),
  ('44708', 'Stark', 'Canton'),
  ('44709', 'Stark', 'Canton'),
  ('44710', 'Stark', 'Canton'),
  ('44711', 'Stark', 'Canton'),
  ('44714', 'Stark', 'Canton'),
  ('44718', 'Stark', 'Canton'),
  ('44720', 'Stark', 'North Canton'),
  ('44721', 'Stark', 'Canton'),
  ('44730', 'Stark', 'East Canton'),
  ('44735', 'Stark', 'Canton'),
  ('44750', 'Stark', 'Canton'),
  ('44767', 'Stark', 'Canton'),
  ('44799', 'Stark', 'Canton')
on conflict (zip) do update set county = excluded.county, city = excluded.city;

-- Each profile remembers its ZIP. Accounts made before this change have
-- none and keep working; they can add one on their profile page.
alter table public.profiles
  add column if not exists zip_code text references public.allowed_zip_codes (zip);

-- Sign-up now requires an allowed ZIP. If it's missing or outside the area,
-- the account is not created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_zip text := left(trim(coalesce(new.raw_user_meta_data ->> 'zip_code', '')), 5);
  zip_city text;
begin
  select a.city into zip_city from public.allowed_zip_codes a where a.zip = new_zip;
  if zip_city is null then
    raise exception 'Sign-up is only open to Stark County, Ohio and neighboring counties (ZIP "%" is not in the area)', new_zip
      using errcode = 'check_violation';
  end if;

  insert into public.profiles (id, display_name, zip_code, location)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        split_part(new.email, '@', 1)
      ),
      50
    ),
    new_zip,
    initcap(zip_city) || ', OH'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
