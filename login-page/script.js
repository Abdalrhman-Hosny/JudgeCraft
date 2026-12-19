if (window.location.hash) {
  try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (_) {}
}

const translations = {
  en: {
    langBtn: 'العربية',
    pageTitle: 'Login & Create Account',
    loginTitle: 'Login',
    roleStudent: 'Student',
    roleMembers: 'University Members',
    roleMembersSub: 'Admin',
    loginUserPh: 'Academic Number or Email',
    loginAdminUserPh: 'Email Address',
    loginPassPh: 'Password',
    forgotPass: 'Forgot password?',
    loginBtn: 'Login',
    orLoginWith: 'Or login with',
    registerTitle: 'Sign Up',
    studentAccountsOnly: 'Student accounts only',
    regUserPh: 'Full Name (English)',
    regAcadPh: 'Academic Number (e.g. 2320324)',
    regPhonePh: 'Phone Number',
    universityLabel: 'University',
    universityPh: 'Select your university',
    uniBatu: 'Borg Al Arab Technological University',
    uniCairo: 'Cairo University',
    uniAlex: 'Alexandria University',
    uniAinShams: 'Ain Shams University',
    uniMansoura: 'Mansoura University',
    uniOther: 'Other University',
    levelLabel: 'Initial Programming Level',
    prefLangLabel: 'Preferred Programming Language',
    lvl1: 'Level 1 - Basics (No Quiz)',
    lvl2: 'Level 2 - Core Algorithms (Placement Quiz)',
    lvl3: 'Level 3 - Intermediate (Placement Quiz)',
    lvl4: 'Level 4 - Advanced (Placement Quiz)',
    regPassPh: 'Password',
    registerBtn: 'Create Account',
    orSignUpWith: 'Or sign up with',
    leftHeading: 'Welcome!',
    leftText: 'New student? Create your account now.',
    leftBtn: 'Sign Up',
    rightHeading: 'Welcome Back!',
    rightText: 'Already have an account? Sign in now.',
    rightBtn: 'Login',
    loginSuccessStudent: 'Logged in successfully as Student!',
    loginSuccessMembers: 'Logged in successfully as University Member (Admin / Academic)!',
    registerSuccessPrefix: 'Student account created! University: ',
    registerSuccessLevel: ' | Initial Programming Level: '
  },
  ar: {
    langBtn: 'English',
    pageTitle: 'تسجيل الدخول وإنشاء حساب',
    loginTitle: 'تسجيل الدخول',
    roleStudent: 'طالب',
    roleMembers: 'أعضاء الجامعة',
    roleMembersSub: 'أدمن',
    loginUserPh: 'الرقم الأكاديمي أو البريد الإلكتروني',
    loginAdminUserPh: 'البريد الإلكتروني',
    loginPassPh: 'كلمة المرور',
    forgotPass: 'نسيت كلمة المرور؟',
    loginBtn: 'تسجيل الدخول',
    orLoginWith: 'أو تسجيل الدخول عبر',
    registerTitle: 'إنشاء حساب',
    studentAccountsOnly: 'حسابات الطلاب فقط',
    regUserPh: 'الاسم بالكامل (بالإنجليزية)',
    regAcadPh: 'الرقم الأكاديمي (مثال: 2320324)',
    regPhonePh: 'رقم التليفون',
    universityLabel: 'الجامعة',
    universityPh: 'اختر جامعتك',
    uniBatu: 'جامعة برج العرب التكنولوجية',
    uniCairo: 'جامعة القاهرة',
    uniAlex: 'جامعة الإسكندرية',
    uniAinShams: 'جامعة عين شمس',
    uniMansoura: 'جامعة المنصورة',
    uniOther: 'جامعة أخرى',
    levelLabel: 'مستواك المبدئي في البرمجة',
    prefLangLabel: 'لغة البرمجة المفضلة للحل',
    lvl1: 'المستوى 1 - الأساسيات (بدون كويز)',
    lvl2: 'المستوى 2 - الخوارزميات الأساسية (بكويز تحديد مستوى)',
    lvl3: 'المستوى 3 - المتوسط (بكويز تحديد مستوى)',
    lvl4: 'المستوى 4 - المتقدم (بكويز تحديد مستوى)',
    regPassPh: 'كلمة المرور',
    registerBtn: 'إنشاء حساب',
    orSignUpWith: 'أو إنشاء حساب عبر',
    leftHeading: 'أهلاً بك!',
    leftText: 'طالب جديد؟ أنشئ حسابك الآن.',
    leftBtn: 'إنشاء حساب',
    rightHeading: 'مرحباً بعودتك!',
    rightText: 'لديك حساب بالفعل؟ سجّل دخولك الآن.',
    rightBtn: 'تسجيل الدخول',
    loginSuccessStudent: 'تم تسجيل الدخول بنجاح كطالب!',
    loginSuccessMembers: 'تم تسجيل الدخول بنجاح كعضو بالجامعة (إداري / أكاديمي)!',
    registerSuccessPrefix: 'تم إنشاء حساب الطالب بنجاح! الجامعة: ',
    registerSuccessLevel: ' | مستواك المبدئي في البرمجة: '
  }
};

let currentLang = 'en';
let selectedRole = 'student';

const authContainer = document.getElementById('authContainer');
const registerToggleBtn = document.getElementById('registerToggleBtn');
const loginToggleBtn = document.getElementById('loginToggleBtn');
const langSwitchBtn = document.getElementById('langSwitchBtn');
const langBtnText = document.getElementById('langBtnText');
const roleTabs = document.querySelectorAll('.role-tab');

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('judge_lang', lang);
  const dict = translations[lang];
  const htmlEl = document.documentElement;

  htmlEl.lang = lang;
  htmlEl.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = dict.pageTitle;
  langBtnText.textContent = dict.langBtn;

  document.body.classList.toggle('lang-ar', lang === 'ar');

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) {
      el.textContent = dict[key];
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (dict[key]) {
      el.placeholder = dict[key];
    }
  });
  updateLoginPlaceholder();
}

function updateLoginPlaceholder() {
  const dict = translations[currentLang] || translations.en;
  const loginUserEl = document.getElementById('loginUsername');
  if (loginUserEl) {
    loginUserEl.placeholder = selectedRole === 'members' ? dict.loginAdminUserPh : dict.loginUserPh;
  }
}

roleTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    roleTabs.forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    selectedRole = tab.getAttribute('data-role');
    updateLoginPlaceholder();
  });
});

langSwitchBtn.addEventListener('click', () => {
  applyLanguage(currentLang === 'en' ? 'ar' : 'en');
});

registerToggleBtn.addEventListener('click', () => {
  authContainer.classList.add('active');
});

loginToggleBtn.addEventListener('click', () => {
  authContainer.classList.remove('active');
});

document.querySelectorAll('.pw-eye-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const inp = document.getElementById(btn.dataset.target);
    if (!inp) return;
    const isHidden = inp.type === 'password';
    inp.type = isHidden ? 'text' : 'password';
    const icon = btn.querySelector('i');
    if (icon) icon.className = isHidden ? 'bx bx-hide' : 'bx bx-show';
  });
});

let loginChallengeToken = '';
let regChallengeToken = '';

function setFieldError(errId, msg, inputEl) {
  const errEl = document.getElementById(errId);
  if (errEl) {
    errEl.textContent = msg || '';
    errEl.classList.toggle('visible', Boolean(msg));
  }
  const box = inputEl ? inputEl.closest('.input-box') : null;
  if (box) box.classList.toggle('has-error', Boolean(msg));
}

function clearFormErrors(prefix) {
  document.querySelectorAll(`[id^="err${prefix}"]`).forEach(el => {
    el.textContent = '';
    el.classList.remove('visible');
  });
  document.querySelectorAll('.input-box.has-error').forEach(el => el.classList.remove('has-error'));
}

async function loadBotChallenge(target) {
  try {
    const res = await fetch('/api/v1/auth/challenge');
    const data = await res.json();
    if (target === 'login') {
      loginChallengeToken = data.token;
      const qEl = document.getElementById('loginChallengeQ');
      if (qEl) qEl.innerHTML = `${currentLang === 'ar' ? 'تحقق بشري: ' : 'Human check: '}<span dir="ltr" style="display:inline-block; unicode-bidi:isolate;">${data.question}</span>`;
    } else {
      regChallengeToken = data.token;
      const qEl = document.getElementById('regChallengeQ');
      if (qEl) qEl.innerHTML = `${currentLang === 'ar' ? 'تحقق بشري: ' : 'Human check: '}<span dir="ltr" style="display:inline-block; unicode-bidi:isolate;">${data.question}</span>`;
    }
  } catch (_) {}
}

document.getElementById('refreshLoginChallenge')?.addEventListener('click', () => loadBotChallenge('login'));
document.getElementById('refreshRegChallenge')?.addEventListener('click', () => loadBotChallenge('register'));

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFormErrors('Login');
  const ar = currentLang === 'ar';
  const emailEl = document.getElementById('loginUsername');
  const passEl = document.getElementById('loginPassword');
  const ansEl = document.getElementById('loginChallengeAns');
  const email = emailEl.value.trim();
  const password = passEl.value;
  const challengeAnswer = ansEl ? ansEl.value.trim() : '';

  let hasErr = false;
  if (!email) {
    setFieldError('errLoginUsername', ar ? 'برجاء ملء هذا الحقل.' : 'Please fill in this field.', emailEl);
    hasErr = true;
  }
  if (!password) {
    setFieldError('errLoginPassword', ar ? 'برجاء إدخال كلمة المرور.' : 'Please enter your password.', passEl);
    hasErr = true;
  }
  if (!challengeAnswer) {
    setFieldError('errLoginChallenge', ar ? 'برجاء حل مسألة التحقق أولاً.' : 'Please solve the human check.', null);
    hasErr = true;
  }
  if (hasErr) return;

  try {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role: selectedRole, challengeToken: loginChallengeToken, challengeAnswer })
    });
    const data = await res.json();
    if (!res.ok) {
      if (data.field === 'challenge') {
        setFieldError('errLoginChallenge', data.error, null);
        loadBotChallenge('login');
      } else {
        setFieldError('errLoginGeneral', data.error || (ar ? 'فشل تسجيل الدخول' : 'Login failed'), null);
        loadBotChallenge('login');
      }
      return;
    }
    localStorage.setItem('judge_page', 'stats');
    localStorage.setItem('judge_student_page', 'dashboard');
    window.location.href = data.redirectTo || (selectedRole === 'student' ? '/student/index.html' : '/admin/index.html');
  } catch (err) {
    setFieldError('errLoginGeneral', ar ? 'تعذر الاتصال بالسيرفر.' : 'Server connection error.', null);
  }
});

let studentEmailDomain = 'judgecraftbatechu.com';

async function loadPublicConfig() {
  try {
    const res = await fetch('/api/v1/public/config');
    if (res.ok) {
      const data = await res.json();
      if (data.studentEmailDomain) studentEmailDomain = data.studentEmailDomain;
      updateRegEmailPreview();
    }
  } catch (_) {}
}

function updateRegEmailPreview() {
  const previewEl = document.getElementById('regEmailPreview');
  const acadEl = document.getElementById('regAcademicNumber');
  if (!previewEl || !acadEl) return;
  const val = acadEl.value.trim().toLowerCase();
  const ar = currentLang === 'ar';
  previewEl.textContent = val
    ? (ar ? `بريدك الجامعي: ${val}@${studentEmailDomain}` : `Your account email: ${val}@${studentEmailDomain}`)
    : (ar ? `سيتم إنشاء إيميلك تلقائياً بصيغة: الرقم@${studentEmailDomain}` : `Email will be: <academic_id>@${studentEmailDomain}`);
}

document.getElementById('regAcademicNumber')?.addEventListener('input', updateRegEmailPreview);

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFormErrors('Reg');
  const ar = currentLang === 'ar';
  const nameEl = document.getElementById('regUsername');
  const acadEl = document.getElementById('regAcademicNumber');
  const levelEl = document.getElementById('initialLevel');
  const prefLangEl = document.getElementById('preferredLanguage');
  const passEl = document.getElementById('regPassword');
  const ansEl = document.getElementById('regChallengeAns');

  const name = nameEl.value.trim();
  const academicNumber = acadEl ? acadEl.value.trim() : '';
  const level = levelEl ? Number(levelEl.value) : 1;
  const preferredLanguage = prefLangEl ? prefLangEl.value : 'C++';
  const password = passEl.value;
  const challengeAnswer = ansEl ? ansEl.value.trim() : '';

  let hasErr = false;
  if (!name) {
    setFieldError('errRegUsername', ar ? 'برجاء ملء الاسم بالكامل.' : 'Please enter your full name.', nameEl);
    hasErr = true;
  } else if (!/^[A-Za-z\s.'-]+$/.test(name)) {
    setFieldError('errRegUsername', ar ? 'يرجى كتابة الاسم بالإنجليزية فقط.' : 'Please enter your name in English letters only.', nameEl);
    hasErr = true;
  }
  if (!academicNumber || !/^[A-Za-z0-9_-]{3,32}$/.test(academicNumber)) {
    setFieldError('errRegAcademicNumber', ar ? 'برجاء إدخال الرقم الأكاديمي بشكل صحيح.' : 'Please enter a valid academic number.', acadEl);
    hasErr = true;
  }
  const isStrongPw = (pw) => pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);
  if (!password || !isStrongPw(password)) {
    setFieldError('errRegPassword', ar
      ? 'كلمة المرور يجب أن لا تقل عن 8 أحرف وتشمل حرفاً كبيراً وصغيراً ورقماً ورمزاً خاصاً.'
      : 'Password must be 8+ chars with uppercase, lowercase, number, and symbol.', passEl);
    hasErr = true;
  }
  if (!challengeAnswer) {
    setFieldError('errRegChallenge', ar ? 'برجاء حل مسألة التحقق أولاً.' : 'Please solve the human check.', null);
    hasErr = true;
  }
  if (hasErr) return;

  try {
    const res = await fetch('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, academicNumber, password, level, preferredLanguage, challengeToken: regChallengeToken, challengeAnswer })
    });
    const data = await res.json();
    if (!res.ok) {
      if (data.field === 'challenge') {
        setFieldError('errRegChallenge', data.error, null);
        loadBotChallenge('register');
      } else if (data.field === 'academicNumber' || data.field === 'email') {
        setFieldError('errRegAcademicNumber', data.error, acadEl);
      } else if (data.field === 'password') {
        setFieldError('errRegPassword', data.error, passEl);
      } else {
        setFieldError('errRegGeneral', data.error || (ar ? 'فشل إنشاء الحساب' : 'Registration failed'), null);
      }
      return;
    }
    localStorage.setItem('judge_student_page', 'dashboard');
    window.location.href = data.redirectTo || '/student/index.html';
  } catch (err) {
    setFieldError('errRegGeneral', ar ? 'تعذر الاتصال بالسيرفر.' : 'Server connection error.', null);
  }
});

loadPublicConfig();
loadBotChallenge('login');
loadBotChallenge('register');
applyLanguage(localStorage.getItem('judge_lang') || 'en');
updateRegEmailPreview();
