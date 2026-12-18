const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'judgecraft-db.json');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const parts = stored.split('$');
  if (parts.length !== 3) return false;
  const [, salt, hashHex] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function createInitialSeed() {
  const adminPass = hashPassword('Admin@123');
  const studentPass = hashPassword('Student@123');

  return {
    school: {
      id: '11111111-1111-1111-1111-111111111111',
      code: 'demo',
      nameAr: 'جامعة برج العرب التكنولوجية',
      nameEn: 'Borg Al Arab Technological University',
      plan: 'paid'
    },
    users: [
      {
        id: 'usr-admin-1',
        name: 'م / امنية عابدين على',
        email: 'admin@demo.local',
        passwordHash: adminPass,
        role: 'college_admin',
        roleLabel: 'College Admin',
        scope: 'all',
        permissions: ['all'],
        level: 4,
        points: 0,
        status: 'active',
        forceChange: false,
        lastLoginAr: 'اليوم',
        lastLoginEn: 'Today'
      },
      {
        id: 'usr-admin-2',
        name: '[ادمن 2]',
        email: 'ta.cs3@batu.edu.eg',
        passwordHash: adminPass,
        role: 'sub_admin',
        roleLabel: 'Sub Admin',
        scope: 'level-3',
        permissions: ['contests'],
        level: 3,
        points: 0,
        status: 'active',
        forceChange: true,
        lastLoginAr: 'أمس',
        lastLoginEn: 'Yesterday'
      },
      {
        id: 'usr-admin-3',
        name: '[ادمن 3]',
        email: 'ta.cs1@batu.edu.eg',
        passwordHash: adminPass,
        role: 'sub_admin',
        roleLabel: 'Sub Admin',
        scope: 'level-1',
        permissions: ['problems', 'bank'],
        level: 1,
        points: 0,
        status: 'active',
        forceChange: true,
        lastLoginAr: 'من 4 أيام',
        lastLoginEn: '4 days ago'
      },
      {
        id: 'usr-stu-1',
        name: 'طالب (1)',
        nameEn: 'Student (1)',
        email: 'student1@demo.local',
        passwordHash: studentPass,
        role: 'student',
        level: 3,
        points: 2150,
        status: 'active',
        lastAr: 'اليوم',
        lastEn: 'Today',
        solvedProblemIds: ['prob-1', 'prob-2', 'prob-3', 'prob-4', 'prob-5']
      },
      {
        id: 'usr-stu-2',
        name: 'طالب (2)',
        nameEn: 'Student (2)',
        email: 'student2@demo.local',
        passwordHash: studentPass,
        role: 'student',
        level: 2,
        points: 1640,
        status: 'active',
        lastAr: 'اليوم',
        lastEn: 'Today',
        solvedProblemIds: ['prob-1', 'prob-2', 'prob-3']
      },
      {
        id: 'usr-stu-3',
        name: 'طالب (3)',
        nameEn: 'Student (3)',
        email: 'student@demo.local',
        passwordHash: studentPass,
        role: 'student',
        level: 2,
        points: 1240,
        status: 'active',
        lastAr: 'اليوم',
        lastEn: 'Today',
        solvedProblemIds: ['prob-1', 'prob-2', 'prob-3', 'prob-4']
      },
      {
        id: 'usr-stu-4',
        name: 'طالب (4)',
        nameEn: 'Student (4)',
        email: 'student4@demo.local',
        passwordHash: studentPass,
        role: 'student',
        level: 2,
        points: 1010,
        status: 'active',
        lastAr: 'من يومين',
        lastEn: '2 days ago',
        solvedProblemIds: ['prob-1', 'prob-2']
      },
      {
        id: 'usr-stu-5',
        name: 'طالب (5)',
        nameEn: 'Student (5)',
        email: 'student5@demo.local',
        passwordHash: studentPass,
        role: 'student',
        level: 2,
        points: 940,
        status: 'active',
        lastAr: 'من 3 أيام',
        lastEn: '3 days ago',
        solvedProblemIds: ['prob-1']
      },
      {
        id: 'usr-stu-6',
        name: 'طالب (6)',
        nameEn: 'Student (6)',
        email: 'student6@demo.local',
        passwordHash: studentPass,
        role: 'student',
        level: 1,
        points: 720,
        status: 'active',
        lastAr: 'من 4 أيام',
        lastEn: '4 days ago',
        solvedProblemIds: ['prob-1']
      },
      {
        id: 'usr-stu-7',
        name: 'طالب (7)',
        nameEn: 'Student (7)',
        email: 'student7@demo.local',
        passwordHash: studentPass,
        role: 'student',
        level: 1,
        points: 560,
        status: 'active',
        lastAr: 'من 5 أيام',
        lastEn: '5 days ago',
        solvedProblemIds: []
      }
    ],
    sessions: [],
    topics: [
      {
        id: 'top-l1-1',
        level: 1,
        order: 1,
        nameAr: 'رياضيات ومحاكاة',
        nameEn: 'Math & Simulation',
        dependsOnAr: '—',
        dependsOnEn: '—',
        resources: [
          { id: 'res-1', type: 'video', title: 'أساسيات الحساب والـ Loops', url: 'https://cp-algorithms.com', paid: false },
          { id: 'res-2', type: 'article', title: 'مقدمة في التعقيد الزمني', url: 'https://usaco.guide', paid: false }
        ]
      },
      {
        id: 'top-l1-2',
        level: 1,
        order: 2,
        nameAr: 'ترتيب وطمع',
        nameEn: 'Sorting & Greedy',
        dependsOnAr: 'رياضيات ومحاكاة',
        dependsOnEn: 'Math & Simulation',
        resources: [
          { id: 'res-3', type: 'link', title: 'دليل الترتيب والخوارزميات الجشعة', url: 'https://usaco.guide', paid: false }
        ]
      },
      {
        id: 'top-1',
        level: 2,
        order: 1,
        nameAr: 'Backtracking وبناء',
        nameEn: 'Backtracking & Construction',
        dependsOnAr: '—',
        dependsOnEn: '—',
        resources: [
          { id: 'res-4', type: 'video', title: 'شرح Recursion & Backtracking', url: 'https://usaco.guide', paid: true },
          { id: 'res-5', type: 'article', title: 'Generating Subsets & Permutations', url: 'https://cp-algorithms.com', paid: false },
          { id: 'res-6', type: 'link', title: 'ملخص مسائل البناء', url: 'https://cses.fi', paid: false }
        ]
      },
      {
        id: 'top-2',
        level: 2,
        order: 2,
        nameAr: 'هياكل بيانات',
        nameEn: 'Data Structures',
        dependsOnAr: 'ترتيب وطمع',
        dependsOnEn: 'Sorting & Greedy',
        resources: [
          { id: 'res-7', type: 'video', title: 'Stack, Queue & Map in C++', url: 'https://cp-algorithms.com', paid: false },
          { id: 'res-8', type: 'article', title: 'Prefix Sums & Two Pointers', url: 'https://usaco.guide', paid: false }
        ]
      },
      {
        id: 'top-3',
        level: 2,
        order: 3,
        nameAr: 'DP أساسي',
        nameEn: 'Basic DP',
        dependsOnAr: 'رياضيات ومحاكاة',
        dependsOnEn: 'Math & Simulation',
        resources: [
          { id: 'res-9', type: 'video', title: 'مقدمة في البرمجة الديناميكية', url: 'https://usaco.guide', paid: true },
          { id: 'res-10', type: 'article', title: 'Memoization vs Tabulation', url: 'https://cp-algorithms.com', paid: false },
          { id: 'res-11', type: 'link', title: 'تمارين CSES DP الأساسية', url: 'https://cses.fi/problemset/', paid: false }
        ]
      },
      {
        id: 'top-4',
        level: 2,
        order: 4,
        nameAr: 'رسوم أساسية',
        nameEn: 'Basic Graphs',
        dependsOnAr: 'هياكل بيانات',
        dependsOnEn: 'Data Structures',
        resources: [
          { id: 'res-12', type: 'video', title: 'تمثيل الرسوم و BFS / DFS', url: 'https://cp-algorithms.com', paid: false },
          { id: 'res-13', type: 'link', title: 'مسائل Graph Traversal', url: 'https://cses.fi', paid: false }
        ]
      },
      {
        id: 'top-l3-1',
        level: 3,
        order: 1,
        nameAr: 'أقصر المسارات',
        nameEn: 'Shortest Paths',
        dependsOnAr: 'رسوم أساسية',
        dependsOnEn: 'Basic Graphs',
        resources: [
          { id: 'res-14', type: 'video', title: 'Dijkstra & Bellman-Ford', url: 'https://cp-algorithms.com', paid: true }
        ]
      },
      {
        id: 'top-l4-1',
        level: 4,
        order: 1,
        nameAr: 'تدفق الشبكات',
        nameEn: 'Network Flow',
        dependsOnAr: 'أقصر المسارات',
        dependsOnEn: 'Shortest Paths',
        resources: [
          { id: 'res-15', type: 'article', title: 'Max Flow - Dinic Algorithm', url: 'https://cp-algorithms.com', paid: false }
        ]
      }
    ],
    problems: [
      {
        id: 'prob-1',
        topicId: 'top-l1-1',
        titleAr: 'مجموع الأرقام',
        titleEn: 'Sum of Digits',
        level: 1,
        topicAr: 'رياضيات ومحاكاة',
        topicEn: 'Math & Simulation',
        sourceType: 'topic',
        sourceAr: 'توبيك',
        sourceEn: 'Topic',
        solved: 48,
        points: 100,
        status: 'published',
        description: 'اقرأ عدداً صحيحاً n، واطبع مجموع أرقامه.',
        inputSpec: 'سطر واحد فيه عدد صحيح n.',
        outputSpec: 'اطبع سطراً واحداً فيه مجموع أرقام n.',
        constraints: '1 ≤ n ≤ 10^9',
        examples: [{ input: '1234', output: '10', note: '1 + 2 + 3 + 4 = 10' }],
        timeLimit: 1000,
        memoryLimit: 256,
        compareMode: 'trim',
        checkerCode: '',
        solutionNotes: 'اقسم الرقم على 10 في حلقة واجمع باقي القسمة n % 10.',
        testCases: [
          { index: 1, input: '5', expected: '5', visible: true, label: 'مثال بسيط' },
          { index: 2, input: '1234', expected: '10', visible: true, label: 'مثال ظاهر' },
          { index: 3, input: '999999999', expected: '81', visible: false, label: 'قيمة كبيرة' }
        ]
      },
      {
        id: 'prob-2',
        topicId: 'top-l1-2',
        titleAr: 'أكبر عنصر',
        titleEn: 'Max Element',
        level: 1,
        topicAr: 'ترتيب وطمع',
        topicEn: 'Sorting & Greedy',
        sourceType: 'topic',
        sourceAr: 'توبيك',
        sourceEn: 'Topic',
        solved: 41,
        points: 100,
        status: 'published',
        description: 'أوجد أكبر عنصر داخل المصفوفة.',
        inputSpec: 'عدد العناصر n يليه n أعداد صحيحة.',
        outputSpec: 'اطبع أكبر عدد.',
        constraints: '1 ≤ n ≤ 10^5',
        examples: [{ input: '4\n2 9 1 5', output: '9', note: '' }],
        timeLimit: 1000,
        memoryLimit: 256,
        compareMode: 'trim',
        checkerCode: '',
        solutionNotes: 'مر على المصفوفة واحفظ أكبر قيمة.',
        testCases: [
          { index: 1, input: '4\n2 9 1 5', expected: '9', visible: true, label: 'مثال المسألة' },
          { index: 2, input: '3\n-5 -2 -9', expected: '-2', visible: false, label: 'أرقام سالبة' }
        ]
      },
      {
        id: 'prob-3',
        topicId: 'top-3',
        titleAr: 'عدد الطرق',
        titleEn: 'Number of Ways',
        level: 2,
        topicAr: 'DP أساسي',
        topicEn: 'Basic DP',
        sourceType: 'topic',
        sourceAr: 'توبيك',
        sourceEn: 'Topic',
        solved: 19,
        points: 100,
        status: 'published',
        description: 'احسب عدد الطرق لتكوين المجموع n برمي النرد (1 إلى 6).',
        inputSpec: 'سطر واحد فيه عدد صحيح n.',
        outputSpec: 'عدد الطرق باقي القسمة على 10^9 + 7.',
        constraints: '1 ≤ n ≤ 10^6',
        examples: [{ input: '3', output: '4', note: '' }],
        timeLimit: 1000,
        memoryLimit: 256,
        compareMode: 'trim',
        checkerCode: '',
        solutionNotes: 'dp[i] = مجموع dp[i-1..i-6] mod 10^9+7.',
        testCases: [
          { index: 1, input: '3', expected: '4', visible: true, label: 'مثال المسألة' },
          { index: 2, input: '4', expected: '8', visible: false, label: 'حالة متوسطة' }
        ]
      },
      {
        id: 'prob-4',
        topicId: 'top-3',
        titleAr: 'أقل عدد عملات',
        titleEn: 'Minimum Coins',
        level: 2,
        topicAr: 'DP أساسي',
        topicEn: 'Basic DP',
        sourceType: 'topic',
        sourceAr: 'توبيك',
        sourceEn: 'Topic',
        solved: 27,
        points: 100,
        status: 'published',
        description: 'أوجد أقل عدد من العملات لتكوين المبلغ المطلوب.',
        inputSpec: 'عدد العملات n والمبلغ x يليهما قيم العملات.',
        outputSpec: 'أقل عدد عملات أو -1.',
        constraints: '1 ≤ n ≤ 100, 1 ≤ x ≤ 10^6',
        examples: [{ input: '3 11\n1 5 7', output: '3', note: '5 + 5 + 1 = 11' }],
        timeLimit: 1000,
        memoryLimit: 256,
        compareMode: 'trim',
        checkerCode: '',
        solutionNotes: 'Classic Unbounded Knapsack / Coin Change DP.',
        testCases: [
          { index: 1, input: '3 11\n1 5 7', expected: '3', visible: true, label: 'مثال المسألة' }
        ]
      },
      {
        id: 'prob-6',
        topicId: 'top-3',
        titleAr: 'مجموع القيم',
        titleEn: 'Sum of Values',
        level: 2,
        topicAr: 'DP أساسي',
        topicEn: 'Basic DP',
        sourceType: 'topic',
        sourceAr: 'توبيك',
        sourceEn: 'Topic',
        solved: 8,
        points: 100,
        status: 'published',
        description: 'اختر عناصر لا تتجاوز سعة الحقيبة لتحقيق أكبر مجموع قيم.',
        inputSpec: 'n والوزن الأقصى W ثم أوزان وقيم العناصر.',
        outputSpec: 'أقصى مجموع قيم ممكن.',
        constraints: '1 ≤ n ≤ 100, 1 ≤ W ≤ 10^5',
        examples: [{ input: '3 4\n1 15\n3 20\n4 30', output: '35', note: '' }],
        timeLimit: 1000,
        memoryLimit: 256,
        compareMode: 'trim',
        checkerCode: '',
        solutionNotes: '0/1 Knapsack DP.',
        testCases: [
          { index: 1, input: '3 4\n1 15\n3 20\n4 30', expected: '35', visible: true, label: 'مثال المسألة' }
        ]
      },
      {
        id: 'prob-7',
        topicId: 'top-1',
        titleAr: 'توليد المجموعات',
        titleEn: 'Generate Subsets',
        level: 2,
        topicAr: 'Backtracking وبناء',
        topicEn: 'Backtracking & Construction',
        sourceType: 'topic',
        sourceAr: 'توبيك',
        sourceEn: 'Topic',
        solved: 22,
        points: 100,
        status: 'published',
        description: 'اطبع عدد المجموعات الجزئية التي مجموعها يساوي k.',
        inputSpec: 'n و k ثم عناصر المصفوفة.',
        outputSpec: 'عدد المجموعات الجزئية.',
        constraints: '1 ≤ n ≤ 20',
        examples: [{ input: '3 3\n1 2 3', output: '2', note: '' }],
        timeLimit: 1000,
        memoryLimit: 256,
        compareMode: 'trim',
        checkerCode: '',
        solutionNotes: 'Recursion يختار أو يترك كل عنصر.',
        testCases: [{ index: 1, input: '3 3\n1 2 3', expected: '2', visible: true, label: 'مثال المسألة' }]
      },
      {
        id: 'prob-8',
        topicId: 'top-2',
        titleAr: 'الأقواس المتوازنة',
        titleEn: 'Balanced Brackets',
        level: 2,
        topicAr: 'هياكل بيانات',
        topicEn: 'Data Structures',
        sourceType: 'topic',
        sourceAr: 'توبيك',
        sourceEn: 'Topic',
        solved: 34,
        points: 100,
        status: 'published',
        description: 'تحقق هل سلسلة الأقواس متوازنة أم لا.',
        inputSpec: 'نص مكون من الأقواس ()[]{}',
        outputSpec: 'YES أو NO.',
        constraints: '1 ≤ |S| ≤ 10^5',
        examples: [{ input: '({[]})', output: 'YES', note: '' }],
        timeLimit: 1000,
        memoryLimit: 256,
        compareMode: 'trim',
        checkerCode: '',
        solutionNotes: 'استخدم Stack لمطابقة كل قوس إغلاق مع آخر قوس فتح.',
        testCases: [{ index: 1, input: '({[]})', expected: 'YES', visible: true, label: 'مثال المسألة' }]
      },
      {
        id: 'prob-5',
        topicId: 'top-l3-1',
        titleAr: 'أقصر طريق',
        titleEn: 'Shortest Path',
        level: 3,
        topicAr: 'أقصر المسارات',
        topicEn: 'Shortest Paths',
        sourceType: 'topic',
        sourceAr: 'توبيك',
        sourceEn: 'Topic',
        solved: 0,
        points: 100,
        status: 'draft',
        description: 'احسب أقصر مسار من العقدة 1 إلى n.',
        inputSpec: 'n, m متبوعة بالوصلات.',
        outputSpec: 'أقصر مسافة.',
        constraints: '1 ≤ n, m ≤ 10^5',
        examples: [{ input: '3 2\n1 2 4\n2 3 5', output: '9', note: '' }],
        timeLimit: 1000,
        memoryLimit: 256,
        compareMode: 'trim',
        checkerCode: '',
        solutionNotes: 'Dijkstra باستخدام priority_queue.',
        testCases: [{ index: 1, input: '3 2\n1 2 4\n2 3 5', expected: '9', visible: true, label: 'مثال المسألة' }]
      }
    ],
    submissions: [
      {
        id: 'sub-1',
        userId: 'usr-stu-3',
        problemId: 'prob-1',
        language: 'C++',
        verdict: 'WA',
        runtimeMs: 12,
        memoryMb: 3,
        failedTest: 3,
        failedLabel: 'قيمة كبيرة',
        actualOutput: '80',
        expectedOutput: '81',
        sourceCode: '#include <iostream>\nusing namespace std;\nint main(){ return 0; }',
        createdAt: new Date(Date.now() - 3600 * 1000).toISOString()
      },
      {
        id: 'sub-2',
        userId: 'usr-stu-3',
        problemId: 'prob-1',
        language: 'C++',
        verdict: 'WA',
        runtimeMs: 10,
        memoryMb: 3,
        failedTest: 2,
        failedLabel: 'مثال ظاهر',
        actualOutput: '9',
        expectedOutput: '10',
        failedInput: '1234',
        sourceCode: '#include <iostream>\nusing namespace std;\nint main(){ cout << 9; }',
        createdAt: new Date(Date.now() - 7200 * 1000).toISOString()
      },
      {
        id: 'sub-3',
        userId: 'usr-stu-3',
        problemId: 'prob-1',
        language: 'C++',
        verdict: 'TLE',
        runtimeMs: 1000,
        memoryMb: 3,
        failedTest: 1,
        failedLabel: 'الوقت انتهى',
        actualOutput: '',
        expectedOutput: '5',
        sourceCode: 'while(true){}',
        createdAt: new Date(Date.now() - 10800 * 1000).toISOString()
      }
    ],
    questionBank: [
      {
        id: 'qb-1',
        titleAr: 'ما ناتج هذا الكود؟',
        titleEn: 'What is the output of this code?',
        level: 2,
        topicAr: 'DP أساسي',
        topicEn: 'Basic DP',
        type: 'code',
        codeSnippet: 'int s = 0;\nfor (int i = 1; i <= 4; i++) s += i;\ncout << s;',
        options: ['4', '10', '15', '24'],
        correctAnswer: '10',
        shownTo: 120,
        correctCount: 46,
        wrongCount: 74
      },
      {
        id: 'qb-2',
        titleAr: 'الصيغة تأخذ وقت O(n)؟',
        titleEn: 'Does this formula run in O(n)?',
        level: 1,
        topicAr: 'ترتيب وطمع',
        topicEn: 'Sorting & Greedy',
        type: 'tf',
        codeSnippet: 'sort(a.begin(), a.end());',
        options: ['صح (True)', 'غلط - تأخذ O(n log n)', 'تأخذ O(1)', 'تأخذ O(n^2) دائماً'],
        correctAnswer: 'غلط - تأخذ O(n log n)',
        shownTo: 210,
        correctCount: 170,
        wrongCount: 40
      },
      {
        id: 'qb-3',
        titleAr: 'أكمل الفراغ في الحلقة لحساب المضروب',
        titleEn: 'Fill in the blank in the factorial loop',
        level: 1,
        topicAr: 'رياضيات ومحاكاة',
        topicEn: 'Math & Simulation',
        type: 'fill',
        codeSnippet: 'long long f = 1;\nfor (int i = 1; i <= n; i++) f ____ i;',
        options: ['+=', '*=', '-=', '/='],
        correctAnswer: '*=',
        shownTo: 198,
        correctCount: 133,
        wrongCount: 65
      },
      {
        id: 'qb-4',
        titleAr: 'صحح الغلط في دالة البحث الثنائي',
        titleEn: 'Fix the bug in binary search',
        level: 2,
        topicAr: 'رسوم أساسية',
        topicEn: 'Basic Graphs',
        type: 'fix',
        codeSnippet: 'int mid = (l + r) / 2;\nif (a[mid] < target) l = mid;',
        options: ['l = mid + 1', 'r = mid + 1', 'l = mid - 1', 'mid = l - r'],
        correctAnswer: 'l = mid + 1',
        shownTo: 96,
        correctCount: 28,
        wrongCount: 68
      },
      {
        id: 'qb-5',
        titleAr: 'أي بنية بيانات تضمن استخراج أصغر عنصر في O(log n)؟',
        titleEn: 'Which data structure extracts min in O(log n)?',
        level: 2,
        topicAr: 'هياكل بيانات',
        topicEn: 'Data Structures',
        type: 'code',
        codeSnippet: '',
        options: ['Stack', 'Priority Queue (Min-Heap)', 'Linked List', 'Queue'],
        correctAnswer: 'Priority Queue (Min-Heap)',
        shownTo: 85,
        correctCount: 61,
        wrongCount: 24
      },
      {
        id: 'qb-6',
        titleAr: 'متى نستخدم BFS لإيجاد أقصر مسار؟',
        titleEn: 'When does BFS find the shortest path?',
        level: 2,
        topicAr: 'رسوم أساسية',
        topicEn: 'Basic Graphs',
        type: 'tf',
        codeSnippet: '',
        options: ['في الرسوم غير الموزونة', 'في الرسوم ذات الأوزان السالبة', 'فقط في الأشجار الثنائية', 'لا يجد أقصر مسار'],
        correctAnswer: 'في الرسوم غير الموزونة',
        shownTo: 74,
        correctCount: 51,
        wrongCount: 23
      },
      {
        id: 'qb-7',
        titleAr: 'ما ناتج dp[4] في مسألة فيبوناتشي dp[0]=0, dp[1]=1؟',
        titleEn: 'What is dp[4] for Fibonacci with dp[0]=0, dp[1]=1?',
        level: 2,
        topicAr: 'DP أساسي',
        topicEn: 'Basic DP',
        type: 'code',
        codeSnippet: 'dp[i] = dp[i-1] + dp[i-2];',
        options: ['2', '3', '5', '8'],
        correctAnswer: '3',
        shownTo: 112,
        correctCount: 84,
        wrongCount: 28
      },
      {
        id: 'qb-8',
        titleAr: 'ما التعقيد الزمني لخوارزمية Backtracking لتوليد كل الـ Subsets لـ n عنصر؟',
        titleEn: 'Time complexity of generating all subsets of n items?',
        level: 2,
        topicAr: 'Backtracking وبناء',
        topicEn: 'Backtracking & Construction',
        type: 'code',
        codeSnippet: '',
        options: ['O(n)', 'O(n log n)', 'O(2^n)', 'O(n!)'],
        correctAnswer: 'O(2^n)',
        shownTo: 92,
        correctCount: 73,
        wrongCount: 19
      }
    ],
    quizSettings: {
      count: 12,
      promotePct: 100,
      stayPct: 50,
      lowerLevelPct: 30,
      cooldownHours: 24
    },
    quizAttempts: [
      {
        id: 'qa-1',
        userId: 'usr-stu-3',
        targetLevel: 2,
        scorePct: 70,
        passed: true,
        weakTopics: [
          { topic: 'DP أساسي', errorPct: 60 },
          { topic: 'رسوم أساسية', errorPct: 40 },
          { topic: 'Backtracking وبناء', errorPct: 20 }
        ],
        aiReport: 'أداؤك كويس في الرياضيات والترتيب، لكن غلطاتك بتركّز في البرمجة الديناميكية. ابدأ توبيك DP أساسي من أول مسألة فيه، وبعدها قفّل الرسوم.',
        createdAt: new Date().toISOString()
      }
    ],
    contests: [
      {
        id: 'cnt-1',
        title: 'هاكاثون الكلية',
        titleEn: 'College Hackathon',
        level: 'المستوى 2',
        date: '2026-12-18',
        time: '18:00',
        startDate: '2026-12-18',
        startTime: '12:00',
        endDate: '2026-12-18',
        endTime: '23:59',
        freezeTime: '22:59',
        registered: 18,
        capacity: 40,
        participants: 18,
        penalty: 20,
        similarityCheck: true,
        status: 'open',
        registeredUserIds: ['usr-stu-1', 'usr-stu-2', 'usr-stu-3'],
        problems: [
          { code: 'A', problemId: 'prob-1', title: 'مجموع الأرقام', desc: 'اقرأ عدداً صحيحاً n، واطبع مجموع أرقامه.', solved: 12, unsolved: 6, compareMode: 'trim', checkerCode: '', hasImage: false, hasTests: true },
          { code: 'B', problemId: 'prob-3', title: 'عدد الطرق', desc: 'احسب عدد الطرق الممكنة للوصول إلى n.', solved: 8, unsolved: 10, compareMode: 'trim', checkerCode: '', hasImage: false, hasTests: true },
          { code: 'C', problemId: 'prob-4', title: 'أقل عدد عملات', desc: 'أقل عدد من العملات لتكوين المبلغ.', solved: 3, unsolved: 15, compareMode: 'checker', checkerCode: '', hasImage: false, hasTests: false },
          { code: 'D', problemId: 'prob-6', title: 'مجموع القيم', desc: 'مسألة حقيبة الظهر الأساسية.', solved: 0, unsolved: 0, compareMode: 'trim', checkerCode: '', hasImage: false, hasTests: false }
        ],
        questions: [
          { id: 'cq-1', userId: 'usr-stu-4', student: 'طالب (4)', problem: 'B', question: 'هل n ممكن تكون صفر؟', answered: true, reply: 'لأ، n ≥ 1', audience: 'all' },
          { id: 'cq-2', userId: 'usr-stu-7', student: 'طالب (7)', problem: 'A', question: 'هل المدخلات فيها مسافات زيادة؟', answered: true, reply: 'لأ', audience: 'student' }
        ]
      },
      {
        id: 'cnt-2',
        title: 'تحدي نهاية الترم',
        titleEn: 'End of Term Challenge',
        level: 'كل المستويات',
        date: '2027-01-10',
        time: '16:00',
        startDate: '2027-01-10',
        startTime: '16:00',
        endDate: '2027-01-10',
        endTime: '19:00',
        freezeTime: '18:30',
        registered: 18,
        capacity: 40,
        participants: 0,
        penalty: 20,
        similarityCheck: true,
        status: 'draft',
        registeredUserIds: [],
        problems: [
          { code: 'A', problemId: 'prob-1', title: '[عنوان]', desc: '[وصف المسألة من ملف Excel]', solved: 0, unsolved: 0, compareMode: 'trim', checkerCode: '', hasImage: false, hasTests: true },
          { code: 'B', problemId: 'prob-2', title: '[عنوان]', desc: '[وصف المسألة من ملف Excel]', solved: 0, unsolved: 0, compareMode: 'trim', checkerCode: '', hasImage: false, hasTests: true }
        ],
        questions: []
      },
      {
        id: 'cnt-3',
        title: 'مسابقة أولى',
        titleEn: 'First Contest',
        level: 'المستوى 1',
        date: '2026-12-10',
        time: '18:00',
        startDate: '2026-12-10',
        startTime: '18:00',
        endDate: '2026-12-10',
        endTime: '21:00',
        freezeTime: '20:30',
        registered: 18,
        capacity: 30,
        participants: 18,
        penalty: 20,
        similarityCheck: true,
        status: 'ended',
        registeredUserIds: ['usr-stu-1', 'usr-stu-2', 'usr-stu-3', 'usr-stu-4'],
        problems: [
          { code: 'A', problemId: 'prob-1', title: 'مجموع الأرقام', desc: 'مجموع أرقام العدد', solved: 16, unsolved: 2, compareMode: 'trim', checkerCode: '', hasImage: false, hasTests: true },
          { code: 'B', problemId: 'prob-2', title: 'أكبر عنصر', desc: 'إيجاد أكبر عنصر', solved: 12, unsolved: 6, compareMode: 'trim', checkerCode: '', hasImage: false, hasTests: true },
          { code: 'C', problemId: 'prob-3', title: 'عدد الطرق', desc: 'عدد الطرق', solved: 5, unsolved: 13, compareMode: 'trim', checkerCode: '', hasImage: false, hasTests: true },
          { code: 'D', problemId: 'prob-4', title: 'أقل عدد عملات', desc: 'أقل عدد عملات', solved: 2, unsolved: 16, compareMode: 'trim', checkerCode: '', hasImage: false, hasTests: true }
        ],
        questions: []
      }
    ],
    notifications: [
      { id: 'ntf-1', kind: 'auto', source: 'college', title: 'مسألة جديدة', message: 'تمت إضافة مسألة جديدة في المستوى 2: DP أساسي', audience: 'المستوى 2', audienceEn: 'Level 2', timeAr: 'اليوم • جديد', timeEn: 'Today • New', status: 'sent' },
      { id: 'ntf-2', kind: 'auto', source: 'system', title: 'إنجاز النقاط', message: 'وصلت لـ 1,000 نقطة، مبروك', audience: 'المستوى 2', audienceEn: 'Level 2', timeAr: 'أمس • جديد', timeEn: 'Yesterday • New', status: 'sent' },
      { id: 'ntf-3', kind: 'contest', source: 'contests', title: 'هاكاثون الكلية', message: 'هاكاثون الكلية: باب الحجز مفتوح', audience: 'كل الطلبة', audienceEn: 'All Students', timeAr: 'أمس', timeEn: 'Yesterday', status: 'sent' },
      { id: 'ntf-4', kind: 'manual', source: 'college', title: 'تذكير بالهاكاثون', message: 'تذكير: تدريب الأسبوع على DP', audience: 'كل الطلبة', audienceEn: 'All Students', timeAr: 'من 3 أيام', timeEn: '3 days ago', status: 'sent' },
      { id: 'ntf-5', kind: 'auto', source: 'system', title: 'إنجاز', message: 'حليت 10 مسائل، كمّل كده', audience: 'المستوى 2', audienceEn: 'Level 2', timeAr: 'من 4 أيام', timeEn: '4 days ago', status: 'sent' }
    ],
    notifSettings: {
      onNewProblem: true,
      onContestOpen: true,
      oneHourBeforeEnd: true
    },
    collegeSettings: {
      logoName: 'batu-logo.png',
      languages: ['C', 'C++', 'Java', 'Python'],
      sessionMinutes: 60,
      maxLoginAttempts: 5,
      verifyEmailOnSignup: true,
      forceAdminPassChange: true,
      aiHintsEnabled: true,
      hintAfterAttempts: 3,
      maxHintsPerProblem: 3,
      disableHintsInContests: true
    },
    auditLogs: [
      { id: 'aud-1', action: 'تحديث صلاحيات مشرف', actor: 'admin@demo.local', timestamp: '2026-12-17 14:20' },
      { id: 'aud-2', action: 'نشر مسألة جديدة', actor: 'admin@demo.local', timestamp: '2026-12-16 19:05' }
    ]
  };
}

function ensureLocalDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (_) {
    const seed = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeLocalDb(db) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

let pgPool = null;
async function getPgPool() {
  if (pgPool) return pgPool;
  if (!process.env.DATABASE_URL) return null;
  try {
    const { Pool } = require('pg');
    pgPool = new Pool({ connectionString: process.env.DATABASE_URL });
    await pgPool.query('SELECT 1');
    return pgPool;
  } catch (_) {
    pgPool = null;
    return null;
  }
}

module.exports = {
  hashPassword,
  verifyPassword,
  ensureLocalDb,
  writeLocalDb,
  createInitialSeed,
  getPgPool,
  DB_FILE
};
