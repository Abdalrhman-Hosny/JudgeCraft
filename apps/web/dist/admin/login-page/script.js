const translations = {
  en: {
    langBtn: 'العربية',
    pageTitle: 'Login & Create Account',
    loginTitle: 'Login',
    roleStudent: 'Student',
    roleMembers: 'University Members',
    roleMembersSub: 'Admin / Academic',
    loginUserPh: 'Username or Email',
    loginPassPh: 'Password',
    forgotPass: 'Forgot password?',
    loginBtn: 'Login',
    orLoginWith: 'Or login with',
    registerTitle: 'Sign Up',
    studentAccountsOnly: 'Student accounts only',
    regUserPh: 'Full Name / Username',
    regEmailPh: 'Email Address',
    universityLabel: 'University',
    universityPh: 'Select your university',
    uniBatu: 'Borg Al Arab Technological University',
    uniCairo: 'Cairo University',
    uniAlex: 'Alexandria University',
    uniAinShams: 'Ain Shams University',
    uniMansoura: 'Mansoura University',
    uniOther: 'Other University',
    levelLabel: 'Initial Programming Level',
    lvl0: 'Level 0 - Complete Beginner',
    lvl1: 'Level 1 - Programming Basics',
    lvl2: 'Level 2 - Intermediate',
    lvl3: 'Level 3 - Advanced',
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
    roleMembersSub: 'إداري / أكاديمي',
    loginUserPh: 'اسم المستخدم أو البريد الإلكتروني',
    loginPassPh: 'كلمة المرور',
    forgotPass: 'نسيت كلمة المرور؟',
    loginBtn: 'تسجيل الدخول',
    orLoginWith: 'أو تسجيل الدخول عبر',
    registerTitle: 'إنشاء حساب',
    studentAccountsOnly: 'حسابات الطلاب فقط',
    regUserPh: 'الاسم بالكامل / اسم المستخدم',
    regEmailPh: 'البريد الإلكتروني',
    universityLabel: 'الجامعة',
    universityPh: 'اختر جامعتك',
    uniBatu: 'جامعة برج العرب التكنولوجية',
    uniCairo: 'جامعة القاهرة',
    uniAlex: 'جامعة الإسكندرية',
    uniAinShams: 'جامعة عين شمس',
    uniMansoura: 'جامعة المنصورة',
    uniOther: 'جامعة أخرى',
    levelLabel: 'مستواك المبدئي في البرمجة',
    lvl0: 'Level 0 - مبتدئ تماماً',
    lvl1: 'Level 1 - أساسيات البرمجة',
    lvl2: 'Level 2 - متوسط',
    lvl3: 'Level 3 - متقدم',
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
let selectedRole = 'members';

const authContainer = document.getElementById('authContainer');
const registerToggleBtn = document.getElementById('registerToggleBtn');
const loginToggleBtn = document.getElementById('loginToggleBtn');
const langSwitchBtn = document.getElementById('langSwitchBtn');
const langBtnText = document.getElementById('langBtnText');
const roleTabs = document.querySelectorAll('.role-tab');

function applyLanguage(lang) {
  currentLang = lang;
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

const ERRORS = { 400: 'راجع البيانات', 401: 'البيانات غلط', 409: 'الحساب موجود', 429: 'محاولات كتير، استنى شوية' };
let csrf = '';
async function post(path, body) {
  const r = await fetch('/api/v1' + path, { method: 'POST', credentials: 'same-origin', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-csrf-token': csrf } });
  if (!r.ok) throw Object.assign(new Error(), { status: r.status });
  return r.json();
}
async function signIn(collegeSlug, email, password) {
  csrf = (await post('/auth/login', { collegeSlug, email, password })).csrfToken;
  const me = await (await fetch('/api/v1/auth/me', { credentials: 'same-origin' })).json();
  location.href = me.user.role === 'student' ? '/#problems' : '/admin/';
}
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('formMsg'); msg.textContent = '';
  try { await signIn(document.getElementById('loginCollege').value.trim(), document.getElementById('loginUsername').value.trim(), document.getElementById('loginPassword').value); }
  catch (err) { msg.textContent = ERRORS[err.status] || 'حصل خطأ، جرّب تاني'; }
});
document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('regMsg'); msg.textContent = '';
  const slug = document.getElementById('universitySelect').value, email = document.getElementById('regEmail').value.trim(), pass = document.getElementById('regPassword').value;
  try { await post('/auth/register', { collegeSlug: slug, fullName: document.getElementById('regUsername').value.trim(), email, password: pass }); await signIn(slug, email, pass); }
  catch (err) { msg.textContent = ERRORS[err.status] || 'حصل خطأ، جرّب تاني'; }
});

applyLanguage('en');
