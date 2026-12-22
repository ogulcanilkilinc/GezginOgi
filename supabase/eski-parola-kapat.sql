-- GezginOgi: eski ortak-parola (x-sync-pass) erişimini kapatır. Canlıya 2026-12-22'de uygulandı.
-- Hiçbir satır silinmez. RLS açık kaldığı ve kural kalmadığı için tablolara API'den erişilemez;
-- veriler veritabanında durur. Geri almak için Bulut Eşleme penceresindeki SQL yeniden çalıştırılır.
drop policy if exists "Guvenli Parola - user_place_state" on public.user_place_state;
drop policy if exists "Guvenli Parola - user_custom_places" on public.user_custom_places;
drop policy if exists "Guvenli Parola - user_documents" on public.user_documents;
drop policy if exists "Guvenli Parola - user_photos" on storage.objects;

-- Eski fotoğraf deposu (boş) herkese açık olmaktan çıkar.
update storage.buckets set public = false where id = 'user_photos';

-- AYRI ADIM, ilk e-posta girişinden sonra: eski 3 kaydı (trip, budget, packing) hesaba kopyalar.
-- Var olan kayıtların üzerine yazmaz. <KULLANICI_ID> yerine auth.users içindeki kimlik konur.
-- insert into public.gz_documents (user_id, id, data, updated_at)
--   select '<KULLANICI_ID>'::uuid, id, data, updated_at from public.user_documents
--   on conflict (user_id, id) do nothing;
