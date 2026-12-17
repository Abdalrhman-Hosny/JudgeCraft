WITH p AS (
  INSERT INTO problems (college_id, topic_id, level_id, title, slug, statement_md, input_md, output_md, points, status, created_by, published_at)
  SELECT u.college_id, (SELECT id FROM topics WHERE level_id=1 ORDER BY id LIMIT 1), 1, 'مجموع الأرقام', 'digit-sum',
         'اقرأ عدداً صحيحاً n، واطبع مجموع أرقامه.', 'سطر واحد فيه n (1 ≤ n ≤ 10^9)', 'مجموع الأرقام', 100, 'published', u.id, now()
  FROM users u WHERE u.email='admin@demo.local'
  ON CONFLICT DO NOTHING RETURNING id)
INSERT INTO test_cases (problem_id, idx, input, expected_output, is_sample) SELECT id, 1, '1234', '10', true FROM p;
