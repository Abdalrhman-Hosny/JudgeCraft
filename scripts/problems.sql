WITH p AS (
  INSERT INTO problems (college_id, topic_id, level_id, title, slug, statement_md, input_md, output_md, points, status, created_by, published_at)
  SELECT u.college_id, (SELECT id FROM topics WHERE level_id=1 ORDER BY id LIMIT 1), 1, 'أكبر عنصر', 'max-of-n', 'اقرأ n ثم n من الأعداد الصحيحة، واطبع أكبرهم.', 'n (1 ≤ n ≤ 1000) ثم n عدد', 'أكبر عدد', 100, 'published', u.id, now()
  FROM users u WHERE u.email='admin@demo.local' ON CONFLICT DO NOTHING RETURNING id)
INSERT INTO test_cases (problem_id, idx, input, expected_output, is_sample) SELECT p.id, t.* FROM p, (VALUES (1,'3
4 9 2','9',true),(2,'1
-5','-5',false),(3,'4
-3 -8 -1 -9','-1',false)) t;
WITH p AS (
  INSERT INTO problems (college_id, topic_id, level_id, title, slug, statement_md, input_md, output_md, points, status, created_by, published_at)
  SELECT u.college_id, (SELECT id FROM topics WHERE level_id=1 ORDER BY id LIMIT 1), 1, 'عد الحروف المتحركة', 'count-vowels', 'اقرأ كلمة بحروف إنجليزية صغيرة، واطبع عدد حروف a e i o u فيها.', 'كلمة طولها من 1 لـ 1000', 'العدد', 100, 'published', u.id, now()
  FROM users u WHERE u.email='admin@demo.local' ON CONFLICT DO NOTHING RETURNING id)
INSERT INTO test_cases (problem_id, idx, input, expected_output, is_sample) SELECT p.id, t.* FROM p, (VALUES (1,'hackathon','3',true),(2,'rhythm','0',false),(3,'aeiou','5',false)) t;
WITH p AS (
  INSERT INTO problems (college_id, topic_id, level_id, title, slug, statement_md, input_md, output_md, points, status, created_by, published_at)
  SELECT u.college_id, (SELECT id FROM topics WHERE level_id=1 ORDER BY id LIMIT 1), 1, 'مجموع من 1 إلى n', 'sum-1-to-n', 'اقرأ n واطبع مجموع الأعداد من 1 إلى n.', 'n (1 ≤ n ≤ 10^9)', 'المجموع. خد بالك من حجم المتغير', 100, 'published', u.id, now()
  FROM users u WHERE u.email='admin@demo.local' ON CONFLICT DO NOTHING RETURNING id)
INSERT INTO test_cases (problem_id, idx, input, expected_output, is_sample) SELECT p.id, t.* FROM p, (VALUES (1,'4','10',true),(2,'1','1',false),(3,'1000000000','500000000500000000',false)) t;
WITH p AS (
  INSERT INTO problems (college_id, topic_id, level_id, title, slug, statement_md, input_md, output_md, points, status, created_by, published_at)
  SELECT u.college_id, (SELECT id FROM topics WHERE level_id=1 ORDER BY id LIMIT 1), 1, 'ترتيب الأعداد', 'sort-numbers', 'رتّب الأعداد تصاعدياً.', 'n (1 ≤ n ≤ 10^5) ثم n عدد', 'الأعداد مرتبة بينها مسافة', 100, 'published', u.id, now()
  FROM users u WHERE u.email='admin@demo.local' ON CONFLICT DO NOTHING RETURNING id)
INSERT INTO test_cases (problem_id, idx, input, expected_output, is_sample) SELECT p.id, t.* FROM p, (VALUES (1,'4
3 1 4 2','1 2 3 4',true),(2,'1
7','7',false),(3,'5
5 5 -1 0 5','-1 0 5 5 5',false)) t;
WITH p AS (
  INSERT INTO problems (college_id, topic_id, level_id, title, slug, statement_md, input_md, output_md, points, status, created_by, published_at)
  SELECT u.college_id, (SELECT id FROM topics WHERE level_id=2 ORDER BY id LIMIT 1), 2, 'طلوع السلم', 'stairs', 'تقدر تطلع درجة أو درجتين. بكام طريقة تطلع n درجة؟', 'n (1 ≤ n ≤ 80)', 'عدد الطرق', 100, 'published', u.id, now()
  FROM users u WHERE u.email='admin@demo.local' ON CONFLICT DO NOTHING RETURNING id)
INSERT INTO test_cases (problem_id, idx, input, expected_output, is_sample) SELECT p.id, t.* FROM p, (VALUES (1,'3','3',true),(2,'1','1',false),(3,'80','37889062373143906',false)) t;
