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

const DEFAULT_CSES_TOPICS = [
  {
    id: 'top-1-1', level: 1, order: 1,
    nameAr: 'Introductory Problems', nameEn: 'Introductory Problems',
    dependsOnAr: '—', dependsOnEn: '—',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على كتابة برامج C++ سريعة الإدخال والإخراج، وحساب التعقيد الزمني (Time Complexity)، وحل مسائل المحاكاة والمنطق الأساسي.',
    outcomeEn: 'After this topic, you will be able to write fast C++ I/O programs, analyze Time Complexity, and solve basic simulation and logic problems.',
    resources: [
      { id: 'res-1-1-v', type: 'video', title: 'C++ Competitive Programming & Time Complexity (Errichto)', url: 'https://www.youtube.com/results?search_query=C%2B%2B+Competitive+Programming+Time+Complexity+Errichto', descAr: 'شرح أساسيات البرمجة التنافسية بلغة C++ وحساب التعقيد الزمني.', descEn: 'Covers C++ competitive programming basics and Time Complexity analysis.', paid: false },
      { id: 'res-1-1-a', type: 'article', title: 'USACO Guide: Time Complexity & Simulation', url: 'https://usaco.guide/bronze/time-comp', descAr: 'مقال شامل لفهم حدود الوقت (Time Limit) وكيفية تقدير سرعة الكود.', descEn: 'Comprehensive guide to understanding Time Limits and estimating code speed.', paid: false }
    ]
  },
  {
    id: 'top-1-2', level: 1, order: 2,
    nameAr: 'Sorting and Searching', nameEn: 'Sorting and Searching',
    dependsOnAr: 'Introductory Problems', dependsOnEn: 'Introductory Problems',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على استخدام std::sort و Binary Search (lower_bound / upper_bound) والبحث على الإجابة (Binary Search on Answer) بكفاءة O(N log N).',
    outcomeEn: 'After this topic, you will be able to use std::sort, Binary Search (lower_bound/upper_bound), and Binary Search on Answer in O(N log N).',
    resources: [
      { id: 'res-1-2-v', type: 'video', title: 'Sorting & Binary Search in C++', url: 'https://www.youtube.com/results?search_query=Sorting+and+Binary+Search+C%2B%2B+competitive+programming', descAr: 'شرح عملي للترتيب والبحث الثنائي في C++ وتطبيقاتهما في المسائل.', descEn: 'Practical walkthrough of sorting and binary search in C++.', paid: false },
      { id: 'res-1-2-a', type: 'article', title: 'USACO Guide: Binary Search', url: 'https://usaco.guide/silver/binary-search', descAr: 'دليل البحث الثنائي على المصفوفات وعلى الدوال الرتيبة في C++.', descEn: 'Guide to binary search on sorted arrays and monotonic predicates in C++.', paid: false }
    ]
  },
  {
    id: 'top-1-3', level: 1, order: 3,
    nameAr: 'Sliding Window Problems', nameEn: 'Sliding Window Problems',
    dependsOnAr: 'Sorting and Searching', dependsOnEn: 'Sorting and Searching',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على حل مسائل المصفوفات الفرعية (Subarrays) باستخدام تقنية المؤشرين (Two Pointers) والنافذة المنزلقة في زمن خطي O(N).',
    outcomeEn: 'After this topic, you will be able to solve subarray problems using Two Pointers and Sliding Window in linear O(N) time.',
    resources: [
      { id: 'res-1-3-v', type: 'video', title: 'Sliding Window Algorithm Full Course', url: 'https://www.youtube.com/results?search_query=Sliding+Window+Algorithm+C%2B%2B+Striver+freeCodeCamp', descAr: 'شرح نماذج النافذة المنزلقة الثابتة والمتغيرة مع أمثلة تطبيقية.', descEn: 'Covers fixed and variable-size sliding window patterns with examples.', paid: false },
      { id: 'res-1-3-a', type: 'article', title: 'USACO Guide: Two Pointers & Sliding Window', url: 'https://usaco.guide/silver/two-pointers', descAr: 'مقال يشرح متى تستخدم Two Pointers وكيفية تقليل التعقيد إلى O(N).', descEn: 'Explains when to use Two Pointers and how to reduce complexity to O(N).', paid: false }
    ]
  },
  {
    id: 'top-1-4', level: 1, order: 4,
    nameAr: 'Bitwise Operations', nameEn: 'Bitwise Operations',
    dependsOnAr: 'Introductory Problems', dependsOnEn: 'Introductory Problems',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على التعامل مع البتات (AND, OR, XOR, Shifts) واستخدام Bitmasks لتمثيل المجموعات الفرعية بسرعة عالية.',
    outcomeEn: 'After this topic, you will be able to manipulate bits (AND, OR, XOR, Shifts) and use Bitmasks to represent subsets efficiently.',
    resources: [
      { id: 'res-1-4-v', type: 'video', title: 'Errichto: Bitwise Operations Tutorial #1 (C++)', url: 'https://www.youtube.com/results?search_query=Errichto+Bitwise+Operations+tutorial+1+C%2B%2B', descAr: 'شرح احترافي للعمليات على البتات وخواص XOR و bitset في C++.', descEn: 'Detailed tutorial on bitwise operators, XOR properties, and C++ bitset.', paid: false },
      { id: 'res-1-4-a', type: 'article', title: 'USACO Guide: Intro to Bitwise Operators', url: 'https://usaco.guide/silver/intro-bitwise', descAr: 'مرجع عملي للعمليات الثنائية وحيل البتات الشائعة في المسابقات.', descEn: 'Practical reference for bitwise operations and common tricks in contests.', paid: false }
    ]
  },

  {
    id: 'top-2-1', level: 2, order: 1,
    nameAr: 'Mathematics', nameEn: 'Mathematics',
    dependsOnAr: 'Introductory Problems', dependsOnEn: 'Introductory Problems',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على حل مسائل نظرية الأعداد: الأعداد الأولية (Sieve)، القاسم المشترك GCD، والحساب المعياري (Modular Arithmetic & Fast Power).',
    outcomeEn: 'After this topic, you will be able to solve Number Theory problems: Sieve of Eratosthenes, GCD, Modular Arithmetic, and Binary Exponentiation.',
    resources: [
      { id: 'res-2-1-v', type: 'video', title: 'Number Theory & Modular Arithmetic in C++', url: 'https://www.youtube.com/results?search_query=Number+Theory+Modular+Arithmetic+C%2B%2B+competitive+programming', descAr: 'شرح الأساسيات الرياضية للبرمجة التنافسية بلغة C++.', descEn: 'Explains essential math and modular arithmetic for competitive programming in C++.', paid: false },
      { id: 'res-2-1-a', type: 'article', title: 'CP-Algorithms: Number Theory & Algebra', url: 'https://cp-algorithms.com/', descAr: 'مرجع خوارزميات الأعداد الأولية والرفع للأس السريع والمعكوس الضربي.', descEn: 'Reference for primes, binary exponentiation, and modular inverse.', paid: false }
    ]
  },
  {
    id: 'top-2-2', level: 2, order: 2,
    nameAr: 'Dynamic Programming', nameEn: 'Dynamic Programming',
    dependsOnAr: 'Sorting and Searching', dependsOnEn: 'Sorting and Searching',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على تحديد حالات الـ DP والانتقالات (Transitions) وبناء حلول Memoization و Tabulation لمسائل Knapsack و LIS والشبكات.',
    outcomeEn: 'After this topic, you will be able to define DP states and transitions, and implement Memoization and Tabulation for Knapsack, LIS, and Grid DP.',
    resources: [
      { id: 'res-2-2-v', type: 'video', title: 'Colin Galen: Deep Understanding of Dynamic Programming', url: 'https://www.youtube.com/results?search_query=Colin+Galen+A+Deep+Understanding+of+Dynamic+Programming+C%2B%2B', descAr: 'فهم عميق لكيفية التفكير في البرمجة الديناميكية وتكوين الحالة.', descEn: 'Deep dive into Dynamic Programming intuition and state formulation.', paid: false },
      { id: 'res-2-2-a', type: 'article', title: 'USACO Guide: Introduction to DP', url: 'https://usaco.guide/gold/intro-dp', descAr: 'مقال تأسيسي في البرمجة الديناميكية مع أمثلة محلولة بـ C++.', descEn: 'Foundational guide to Dynamic Programming with C++ examples.', paid: false }
    ]
  },
  {
    id: 'top-2-3', level: 2, order: 3,
    nameAr: 'Graph Algorithms', nameEn: 'Graph Algorithms',
    dependsOnAr: 'Dynamic Programming', dependsOnEn: 'Dynamic Programming',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على تمثيل الرسوم البيانية (Adjacency List) وتطبيق BFS و DFS و Dijkstra و DSU لإيجاد المسارات والمكونات المتصلة.',
    outcomeEn: 'After this topic, you will be able to represent graphs with adjacency lists and implement BFS, DFS, Dijkstra, and DSU.',
    resources: [
      { id: 'res-2-3-v', type: 'video', title: 'Colin Galen: Fundamental Graphs Knowledge (C++)', url: 'https://www.youtube.com/results?search_query=Colin+Galen+Fundamental+Graphs+Knowledge+C%2B%2B', descAr: 'شرح أساسيات الجراف والتنقل عبر BFS و DFS وأقصر المسارات.', descEn: 'Covers graph fundamentals, BFS/DFS traversals, and shortest paths.', paid: false },
      { id: 'res-2-3-a', type: 'article', title: 'CP-Algorithms: Graph Algorithms', url: 'https://cp-algorithms.com/', descAr: 'شروحات وأكواد C++ جاهزة لخوارزميات الرسوم البيانية.', descEn: 'Detailed explanations and C++ implementations for graph algorithms.', paid: false }
    ]
  },
  {
    id: 'top-2-4', level: 2, order: 4,
    nameAr: 'Construction Problems', nameEn: 'Construction Problems',
    dependsOnAr: 'Sorting and Searching', dependsOnEn: 'Sorting and Searching',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على استنتاج أنماط البناء (Constructive Algorithms) وإثبات صحة الترتيب أو المصفوفة المطلوبة في المسألة.',
    outcomeEn: 'After this topic, you will be able to derive patterns for Constructive Algorithms and build valid structures meeting problem constraints.',
    resources: [
      { id: 'res-2-4-v', type: 'video', title: 'Constructive Algorithms in Competitive Programming (C++)', url: 'https://www.youtube.com/results?search_query=Constructive+Algorithms+Competitive+Programming+C%2B%2B', descAr: 'استراتيجيات التفكير في المسائل البنائية واستكشاف الحالات الصغيرة.', descEn: 'Strategies for constructive problems and pattern discovery.', paid: false },
      { id: 'res-2-4-a', type: 'article', title: 'USACO Guide: Greedy & Constructive Thinking', url: 'https://usaco.guide/bronze/greedy', descAr: 'مقال يشرح التفكير البنائي والاختيارات الطمعية الصحيحة.', descEn: 'Guide to constructive thinking and greedy strategies.', paid: false }
    ]
  },

  {
    id: 'top-3-1', level: 3, order: 1,
    nameAr: 'Range Queries', nameEn: 'Range Queries',
    dependsOnAr: 'Dynamic Programming', dependsOnEn: 'Dynamic Programming',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على بناء Segment Tree و Fenwick Tree (BIT) و Sparse Table للاستعلام وتحديث النطاقات في زمن O(log N).',
    outcomeEn: 'After this topic, you will be able to build Segment Trees, Fenwick Trees (BIT), and Sparse Tables for O(log N) range queries and updates.',
    resources: [
      { id: 'res-3-1-v', type: 'video', title: 'Segment Tree & Fenwick Tree in C++', url: 'https://www.youtube.com/results?search_query=Segment+Tree+and+Fenwick+Tree+C%2B%2B+Striver', descAr: 'شرح بناء Segment Tree و Lazy Propagation و Fenwick Tree خطوة بخطوة.', descEn: 'Step-by-step C++ tutorial for Segment Tree, Lazy Propagation, and BIT.', paid: false },
      { id: 'res-3-1-a', type: 'article', title: 'CP-Algorithms: Segment Tree & Fenwick Tree', url: 'https://cp-algorithms.com/', descAr: 'مرجع شامل لهياكل بيانات النطاقات وتطبيقاتها المتقدمة.', descEn: 'Comprehensive reference for range query data structures in C++.', paid: false }
    ]
  },
  {
    id: 'top-3-2', level: 3, order: 2,
    nameAr: 'Tree Algorithms', nameEn: 'Tree Algorithms',
    dependsOnAr: 'Graph Algorithms', dependsOnEn: 'Graph Algorithms',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على حساب أحجام الأشجار الفرعية (Subtrees)، القطر (Diameter)، وأقرب سلف مشترك (LCA) باستخدام Binary Lifting.',
    outcomeEn: 'After this topic, you will be able to compute subtree sizes, tree diameter, and Lowest Common Ancestor (LCA) via Binary Lifting.',
    resources: [
      { id: 'res-3-2-v', type: 'video', title: 'Tree Algorithms, Diameter & Binary Lifting LCA (C++)', url: 'https://www.youtube.com/results?search_query=Tree+Algorithms+Binary+Lifting+LCA+C%2B%2B+competitive+programming', descAr: 'شرح خوارزميات الأشجار وحساب LCA بـ Binary Lifting في C++.', descEn: 'Explains tree algorithms and Binary Lifting LCA in C++.', paid: false },
      { id: 'res-3-2-a', type: 'article', title: 'USACO Guide: Introduction to Tree Algorithms', url: 'https://usaco.guide/silver/intro-tree', descAr: 'مقال يشرح خصائص الأشجار وطرق تنفيذ DFS عليها بكفاءة.', descEn: 'Guide to tree properties and efficient DFS implementations.', paid: false }
    ]
  },
  {
    id: 'top-3-3', level: 3, order: 3,
    nameAr: 'String Algorithms', nameEn: 'String Algorithms',
    dependsOnAr: 'Dynamic Programming', dependsOnEn: 'Dynamic Programming',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على تنفيذ مطابقة النصوص السريعة باستخدام KMP و Z-Algorithm و String Hashing و Trie في زمن خطي O(N).',
    outcomeEn: 'After this topic, you will be able to perform fast string matching using KMP, Z-Algorithm, String Hashing, and Trie in O(N) time.',
    resources: [
      { id: 'res-3-3-v', type: 'video', title: 'KMP, Z-Algorithm & String Hashing in C++', url: 'https://www.youtube.com/results?search_query=KMP+Z+algorithm+String+Hashing+C%2B%2B+competitive+programming', descAr: 'شرح خوارزميات البحث في النصوص وتجنب التصادم في الـ Hashing.', descEn: 'Covers string matching algorithms and collision-safe hashing in C++.', paid: false },
      { id: 'res-3-3-a', type: 'article', title: 'CP-Algorithms: Prefix Function (KMP) & Z-Function', url: 'https://cp-algorithms.com/', descAr: 'شرح رياضي وتطبيقي لـ KMP و Z-Function بلغة C++.', descEn: 'Mathematical and C++ implementation guide for KMP and Z-Function.', paid: false }
    ]
  },
  {
    id: 'top-3-4', level: 3, order: 4,
    nameAr: 'Counting Problems', nameEn: 'Counting Problems',
    dependsOnAr: 'Mathematics', dependsOnEn: 'Mathematics',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على حل مسائل التوافيق والتباديل (nCr mod p) ومبدأ التضمين والاستبعاد (Inclusion-Exclusion) والعد بالـ DP.',
    outcomeEn: 'After this topic, you will be able to solve combinatorics (nCr mod p), Inclusion-Exclusion Principle, and counting DP problems.',
    resources: [
      { id: 'res-3-4-v', type: 'video', title: 'Combinatorics, nCr mod p & Inclusion-Exclusion (C++)', url: 'https://www.youtube.com/results?search_query=Combinatorics+nCr+mod+p+C%2B%2B+competitive+programming', descAr: 'شرح حساب التوافيق مع باقي القسمة وتطبيقات التضمين والاستبعاد.', descEn: 'Explains modular combinatorics and Inclusion-Exclusion in C++.', paid: false },
      { id: 'res-3-4-a', type: 'article', title: 'USACO Guide: Combinatorics & Counting', url: 'https://usaco.guide/gold/combo', descAr: 'دليل متكامل لمسائل العد والاحتمالات في البرمجة التنافسية.', descEn: 'Complete guide to combinatorics and counting in competitive programming.', paid: false }
    ]
  },
  {
    id: 'top-3-5', level: 3, order: 5,
    nameAr: 'Additional Problems I', nameEn: 'Additional Problems I',
    dependsOnAr: 'Tree Algorithms', dependsOnEn: 'Tree Algorithms',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على دمج أكثر من خوارزمية (مثل DP + Graphs أو Binary Search + Data Structures) لحل مسائل متعددة الأفكار.',
    outcomeEn: 'After this topic, you will be able to combine multiple techniques (e.g., DP + Graphs, Binary Search + Data Structures) for multi-step problems.',
    resources: [
      { id: 'res-3-5-v', type: 'video', title: 'CSES Additional Problems Walkthrough (C++)', url: 'https://www.youtube.com/results?search_query=CSES+Additional+Problems+C%2B%2B', descAr: 'حلول وشرح أفكار مختلطة من مسائل CSES الإضافية.', descEn: 'Walkthroughs of mixed-concept problems from CSES Additional Problems.', paid: false },
      { id: 'res-3-5-a', type: 'article', title: 'USACO Guide: Problem Solving Patterns', url: 'https://usaco.guide/', descAr: 'تطبيقات متنوعة لربط المفاهيم الخوارزمية معاً.', descEn: 'Diverse applications combining multiple algorithmic concepts.', paid: false }
    ]
  },

  {
    id: 'top-4-1', level: 4, order: 1,
    nameAr: 'Geometry', nameEn: 'Geometry',
    dependsOnAr: 'Mathematics', dependsOnEn: 'Mathematics',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على استخدام المتجهات و Cross/Dot Product وحساب تقاطع القطع المستقيمة وبناء Convex Hull و Sweep Line.',
    outcomeEn: 'After this topic, you will be able to use vectors, Cross/Dot Products, segment intersection, Convex Hull, and Sweep Line algorithms.',
    resources: [
      { id: 'res-4-1-v', type: 'video', title: 'Errichto: Computational Geometry & Convex Hull (C++)', url: 'https://www.youtube.com/results?search_query=Errichto+Geometry+Convex+Hull+C%2B%2B', descAr: 'شرح الهندسة التحليلية في المسابقات وتفادي أخطاء الدقة العشرية.', descEn: 'Covers computational geometry in C++ and avoiding floating-point precision bugs.', paid: false },
      { id: 'res-4-1-a', type: 'article', title: 'CP-Algorithms: Computational Geometry', url: 'https://cp-algorithms.com/', descAr: 'مرجع قوانين الهندسة الحسابية وتنفيذ Convex Hull بـ C++.', descEn: 'Reference for computational geometry primitives and Convex Hull in C++.', paid: false }
    ]
  },
  {
    id: 'top-4-2', level: 4, order: 2,
    nameAr: 'Advanced Graph Problems', nameEn: 'Advanced Graph Problems',
    dependsOnAr: 'Graph Algorithms', dependsOnEn: 'Graph Algorithms',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على إيجاد المكونات القوية الترابط (SCC / Tarjan)، الجسور، و Max Flow / Min Cut في الشبكات.',
    outcomeEn: 'After this topic, you will be able to find Strongly Connected Components (SCC), Bridges, Articulation Points, and Max Flow / Min Cut.',
    resources: [
      { id: 'res-4-2-v', type: 'video', title: 'Tarjan SCC & Max Flow in C++', url: 'https://www.youtube.com/results?search_query=Tarjan+SCC+Max+Flow+C%2B%2B+competitive+programming', descAr: 'شرح خوارزميات الجراف المتقدمة مثل Tarjan و Dinic Max Flow.', descEn: 'Explains advanced graph algorithms like Tarjan SCC and Dinic Max Flow.', paid: false },
      { id: 'res-4-2-a', type: 'article', title: 'CP-Algorithms: Flows & Connectivity', url: 'https://cp-algorithms.com/', descAr: 'شروحات وأكواد C++ لخوارزميات التدفق الأعظمي والترابط القوي.', descEn: 'C++ guides for Max Flow, Min Cut, and Graph Connectivity.', paid: false }
    ]
  },
  {
    id: 'top-4-3', level: 4, order: 3,
    nameAr: 'Interactive Problems', nameEn: 'Interactive Problems',
    dependsOnAr: 'Construction Problems', dependsOnEn: 'Construction Problems',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على التعامل مع المسائل التفاعلية عبر الإدخال/الإخراج المباشر وعمل flush للـ buffer مع تقليص عدد الاستعلامات.',
    outcomeEn: 'After this topic, you will be able to solve interactive problems with proper output flushing and minimal query strategies.',
    resources: [
      { id: 'res-4-3-v', type: 'video', title: 'Interactive Problems in Competitive Programming (C++)', url: 'https://www.youtube.com/results?search_query=Interactive+Problems+Competitive+Programming+C%2B%2B', descAr: 'طريقة اختبار وحل المسائل التفاعلية في C++ وتفادي Idleness Limit.', descEn: 'How to solve and test interactive problems in C++ without Idleness Limit.', paid: false },
      { id: 'res-4-3-a', type: 'article', title: 'USACO Guide: Interactive Problems', url: 'https://usaco.guide/adv/', descAr: 'دليل التعامل مع المسائل التفاعلية و std::endl / fflush.', descEn: 'Guide to interactive problems, flushing buffers, and query bounds.', paid: false }
    ]
  },
  {
    id: 'top-4-4', level: 4, order: 4,
    nameAr: 'Advanced Techniques', nameEn: 'Advanced Techniques',
    dependsOnAr: 'Range Queries', dependsOnEn: 'Range Queries',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على تطبيق تقنيات متقدمة مثل Meet in the Middle، خوارزمية Mo، و Convex Hull Trick لتسريع الـ DP.',
    outcomeEn: 'After this topic, you will be able to apply Meet in the Middle, Mo’s Algorithm, and Convex Hull Trick to optimize DP and queries.',
    resources: [
      { id: 'res-4-4-v', type: 'video', title: "Meet in the Middle, Mo's Algorithm & CHT (C++)", url: 'https://www.youtube.com/results?search_query=Meet+in+the+middle+Mo+algorithm+Convex+Hull+Trick+C%2B%2B', descAr: 'شرح تقنيات تحسين الوقت المتقدمة للمستويات العالية في C++.', descEn: 'Covers advanced optimization techniques for competitive programming in C++.', paid: false },
      { id: 'res-4-4-a', type: 'article', title: 'USACO Guide: Platinum Advanced Techniques', url: 'https://usaco.guide/plat/', descAr: 'موضوعات متقدمة في تحسين الـ DP وتقسيم الجذر التربيعي.', descEn: 'Platinum modules on DP optimizations and sqrt decomposition.', paid: false }
    ]
  },
  {
    id: 'top-4-5', level: 4, order: 5,
    nameAr: 'Additional Problems II', nameEn: 'Additional Problems II',
    dependsOnAr: 'Advanced Techniques', dependsOnEn: 'Advanced Techniques',
    outcomeAr: 'بعد هذا التوبيك ستكون قادراً على التعامل مع أصعب مسائل المسابقات التي تجمع بين الهندسة، الجراف المتقدم، وهياكل البيانات المعقدة.',
    outcomeEn: 'After this topic, you will be able to tackle contest-hard problems combining Geometry, Advanced Graphs, and complex Data Structures.',
    resources: [
      { id: 'res-4-5-v', type: 'video', title: 'CSES Advanced Problems Editorial Walkthroughs (C++)', url: 'https://www.youtube.com/results?search_query=CSES+Advanced+Problems+C%2B%2B+solution', descAr: 'تحليل وحلول مسائل المستوى المتقدم في CSES بلغة C++.', descEn: 'In-depth C++ solutions and analysis for CSES advanced problems.', paid: false },
      { id: 'res-4-5-a', type: 'article', title: 'USACO Guide: Advanced Topics', url: 'https://usaco.guide/adv/', descAr: 'مرجع للمسائل المتقدمة وأفكار الأولمبياد.', descEn: 'Reference for advanced olympiad-level problem solving.', paid: false }
    ]
  }
];

function createInitialSeed() {
  const adminPass = hashPassword('Bhsnyb27621@@@');

  return {
    school: {
      id: '11111111-1111-1111-1111-111111111111',
      code: 'batu',
      nameAr: 'جامعة برج العرب التكنولوجية',
      nameEn: 'Borg Al Arab Technological University',
      plan: 'paid'
    },
    users: [
      {
        id: 'usr-admin-1',
        name: 'مدير النظام',
        nameEn: 'System Admin',
        email: 'hsnyb2762@gmail.com',
        passwordHash: adminPass,
        role: 'college_admin',
        roleLabel: 'College Admin',
        scope: 'all',
        permissions: ['all'],
        level: 4,
        points: 0,
        status: 'active',
        forceChange: false,
        lastLoginAr: '—',
        lastLoginEn: '—'
      }
    ],
    sessions: [],
    topics: JSON.parse(JSON.stringify(DEFAULT_CSES_TOPICS)),
    problems: [],
    questionBank: [],
    quizSettings: {
      count: 12,
      promotePct: 100,
      stayPct: 50,
      lowerLevelPct: 30,
      cooldownHours: 24
    },
    quizAttempts: [],
    submissions: [],
    contests: [],
    notifications: [],
    notifSettings: {
      onNewProblem: true,
      onContestOpen: true,
      oneHourBeforeEnd: true
    },
    collegeSettings: {
      languages: ['C', 'C++', 'Java', 'Python'],
      sessionMinutes: 60,
      verifyEmailOnSignup: true,
      aiHintsEnabled: true,
      hintAfterAttempts: 3,
      maxHintsPerProblem: 3,
      disableHintsInContests: true
    },
    auditLogs: []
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
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (!Array.isArray(db.topics) || !db.topics.length) {
      db.topics = JSON.parse(JSON.stringify(DEFAULT_CSES_TOPICS));
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
    } else {
      let dirty = false;
      const defaultById = new Map(DEFAULT_CSES_TOPICS.map(t => [t.id, t]));
      for (const t of db.topics) {
        const def = defaultById.get(t.id);
        if (!def) continue;
        if (!t.outcomeAr && def.outcomeAr) { t.outcomeAr = def.outcomeAr; dirty = true; }
        if (!t.outcomeEn && def.outcomeEn) { t.outcomeEn = def.outcomeEn; dirty = true; }
        if ((!Array.isArray(t.resources) || !t.resources.length) && def.resources.length) {
          t.resources = JSON.parse(JSON.stringify(def.resources));
          dirty = true;
        }
      }
      if (dirty) fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
    }
    return db;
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
