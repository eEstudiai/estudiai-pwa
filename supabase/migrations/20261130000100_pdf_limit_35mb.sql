-- Aumenta o tamanho maximo de cada PDF de apostila de 30 MB para 35 MB.
-- Continua aceitando somente PDF.
-- 35 MB = 35 * 1024 * 1024 = 36700160 bytes.
update storage.buckets
set file_size_limit = 36700160,
    allowed_mime_types = array['application/pdf']
where id = 'study-materials';
