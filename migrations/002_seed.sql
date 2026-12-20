-- JudgeCraft Initial Seed Data (BATU / Demo School)

INSERT INTO schools (id, code, name_ar, name_en)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'demo',
  'جامعة برج العرب التكنولوجية',
  'Borg Al Arab Technological University'
) ON CONFLICT (code) DO NOTHING;

INSERT INTO quiz_settings (school_id, questions_count, promote_pct, stay_pct, lower_level_pct, cooldown_hours)
VALUES ('11111111-1111-1111-1111-111111111111', 12, 100, 50, 30, 24)
ON CONFLICT (school_id) DO NOTHING;

INSERT INTO college_settings (school_id)
VALUES ('11111111-1111-1111-1111-111111111111')
ON CONFLICT (school_id) DO NOTHING;

INSERT INTO topics (id, school_id, level, sort_order, name_ar, name_en, depends_on_ar, depends_on_en)
VALUES
  ('top-l1-1', '11111111-1111-1111-1111-111111111111', 1, 1, 'رياضيات ومحاكاة', 'Math & Simulation', '—', '—'),
  ('top-l1-2', '11111111-1111-1111-1111-111111111111', 1, 2, 'ترتيب وطمع', 'Sorting & Greedy', 'رياضيات ومحاكاة', 'Math & Simulation'),
  ('top-1', '11111111-1111-1111-1111-111111111111', 2, 1, 'Backtracking وبناء', 'Backtracking & Construction', '—', '—'),
  ('top-2', '11111111-1111-1111-1111-111111111111', 2, 2, 'هياكل بيانات', 'Data Structures', 'ترتيب وطمع', 'Sorting & Greedy'),
  ('top-3', '11111111-1111-1111-1111-111111111111', 2, 3, 'DP أساسي', 'Basic DP', 'رياضيات ومحاكاة', 'Math & Simulation'),
  ('top-4', '11111111-1111-1111-1111-111111111111', 2, 4, 'رسوم أساسية', 'Basic Graphs', 'هياكل بيانات', 'Data Structures'),
  ('top-l3-1', '11111111-1111-1111-1111-111111111111', 3, 1, 'أقصر المسارات', 'Shortest Paths', 'رسوم أساسية', 'Basic Graphs'),
  ('top-l4-1', '11111111-1111-1111-1111-111111111111', 4, 1, 'تدفق الشبكات', 'Network Flow', 'أقصر المسارات', 'Shortest Paths')
ON CONFLICT (id) DO NOTHING;

INSERT INTO problems (id, school_id, topic_id, title_ar, title_en, level, source_type, points, status, description, input_spec, output_spec, constraints_text, examples)
VALUES
  ('prob-1', '11111111-1111-1111-1111-111111111111', 'top-l1-1', 'مجموع الأرقام', 'Sum of Numbers', 1, 'topic', 100, 'published', 'اقرأ عدداً صحيحاً n، واطبع مجموع أرقامه.', 'سطر واحد فيه عدد صحيح n.', 'اطبع سطراً واحداً فيه مجموع أرقام n.', '1 ≤ n ≤ 10^9', '[{"input":"1234","output":"10"}]'::jsonb),
  ('prob-2', '11111111-1111-1111-1111-111111111111', 'top-l1-2', 'أكبر عنصر', 'Max Element', 1, 'topic', 100, 'published', 'أوجد أكبر عنصر في المصفوفة.', 'عدد العناصر n يليه n أعداد.', 'أكبر عدد في المصفوفة.', '1 ≤ n ≤ 10^5', '[{"input":"4\n2 9 1 5","output":"9"}]'::jsonb),
  ('prob-3', '11111111-1111-1111-1111-111111111111', 'top-3', 'عدد الطرق', 'Number of Ways', 2, 'topic', 100, 'published', 'احسب عدد الطرق لتكوين المجموع المطلوب.', 'عدد صحيح n.', 'عدد الطرق باقي القسمة على 10^9+7.', '1 ≤ n ≤ 10^5', '[{"input":"3","output":"4"}]'::jsonb),
  ('prob-4', '11111111-1111-1111-1111-111111111111', 'top-3', 'أقل عدد عملات', 'Minimum Coins', 2, 'topic', 100, 'published', 'أوجد أقل عدد من العملات لتكوين القيمة n.', 'عدد صحيح n.', 'أقل عدد عملات.', '1 ≤ n ≤ 10^6', '[{"input":"11","output":"3"}]'::jsonb),
  ('prob-5', '11111111-1111-1111-1111-111111111111', 'top-l3-1', 'أقصر طريق', 'Shortest Path', 3, 'topic', 100, 'draft', 'أقصر مسافة من العقدة 1 إلى n.', 'n, m والوصلات.', 'أقصر مسافة.', '1 ≤ n ≤ 10^5', '[{"input":"3 2\n1 2 4\n2 3 5","output":"9"}]'::jsonb)
ON CONFLICT (id) DO NOTHING;
