-- Promote a user to admin after they register:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'SEU_EMAIL');

select code, active from public.class_codes;
select count(*) as questions from public.questions;
select role, count(*) from public.profiles group by role;
