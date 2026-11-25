-- Dados para a base de dados LOCAL (supabase start / supabase db reset).
-- Nunca é aplicado ao projeto publicado: `supabase db push` só aplica migrations.
--
-- Contas (palavras-passe só para testes locais):
--   dulce      / dulce123    professora titular (teacher): pode fazer tudo
--   convidado  / convidado   auditoria (auditor): vê tudo, não altera nada

do $$
declare
  acc record;
begin
  for acc in
    select * from (values
      ('00000000-0000-4000-8000-000000000001'::uuid, 'dulce',     'dulce123',  'Dulce',     'teacher'),
      ('00000000-0000-4000-8000-000000000002'::uuid, 'convidado', 'convidado', 'Convidado', 'auditor')
    ) as v(id, username, password, display_name, role)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', acc.id, 'authenticated', 'authenticated',
      acc.username || '@example.com',
      extensions.crypt(acc.password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(),
      '', '', '', ''
    ) on conflict (id) do nothing;

    insert into auth.identities (
      id, user_id, provider_id, provider, identity_data,
      last_sign_in_at, created_at, updated_at
    ) values (
      acc.id, acc.id, acc.id::text, 'email',
      jsonb_build_object('sub', acc.id::text, 'email', acc.username || '@example.com',
                         'email_verified', true),
      now(), now(), now()
    ) on conflict do nothing;

    insert into public.professors (id, username, display_name, role)
    values (acc.id, acc.username, acc.display_name, acc.role)
    on conflict (id) do update
      set username = excluded.username,
          display_name = excluded.display_name,
          role = excluded.role;
  end loop;
end $$;
