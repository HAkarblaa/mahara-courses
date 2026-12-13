"use strict";

const courses = [
  { id:"excel", title:"Excel", name:"أساسيات Excel", mark:"X", color:"#127849", type:"أوفيس", hours:4, level:"مبتدئ", topics:["واجهة Excel وإدخال البيانات","تنسيق الجداول والخلايا","الدوال SUM وAVERAGE","إنشاء المخططات البيانية"] },
  { id:"word", title:"Word", name:"الكتابة والتنسيق في Word", mark:"W", color:"#1955af", type:"أوفيس", hours:3, level:"مبتدئ", topics:["إنشاء مستند جديد","تنسيق النص والعناوين","إدراج الصور والجداول"] },
  { id:"photoshop", title:"Photoshop", name:"التصميم في Photoshop", mark:"Ps", color:"#06365f", type:"تصميم", hours:8, level:"متوسط", topics:["واجهة Photoshop","الطبقات والأقنعة","تصدير الصور"] },
  { id:"powerpoint", title:"PowerPoint", name:"العروض في PowerPoint", mark:"P", color:"#b13a25", type:"أوفيس", hours:3, level:"مبتدئ", topics:["إنشاء عرض","تنسيق الشرائح","تقديم العرض"] },
  { id:"canva", title:"Canva", name:"التصميم في Canva", mark:"C", color:"#6051be", type:"تصميم", hours:5, level:"مبتدئ", topics:["اختيار قالب","تخصيص التصميم","تنزيل النتيجة"] }
];

const app = document.querySelector("#app");
const state = {profile:null, enrollments:{}, active:false};
const reminders = JSON.parse(localStorage.getItem("mahara-reminders") || "{}");
state.reminders = reminders.enabled;
state.sessionReminders = reminders.sessions;
let admin = false;
let demoMode = false;
const save = () => localStorage.setItem("mahara-reminders",JSON.stringify({enabled:state.reminders,sessions:state.sessionReminders}));
const states = {pending:"بانتظار المراجعة",approved:"مقبول",rejected:"مرفوض",suspended:"موقوف"};

async function restoreAccount() {
  const [profile] = await cloud.rest("mahara_students?id=eq."+cloud.id);
  state.profile = profile;
  state.active = Boolean(profile);
  state.enrollments = {};
  if (profile?.status === "approved") {
    const rows = await cloud.rest("mahara_progress?select=course,entry");
    state.enrollments = Object.fromEntries(rows.map(row => [row.course,row.entry]));
  }
}
async function loadAdmin() {
  try { admin = await cloud.rest("rpc/mahara_is_admin",{method:"POST",body:{}}); }
  catch { admin = false; }
  renderQuickMenu();
  if (["#account","#admin","#course-admin","#course-requests"].includes(location.hash.split("/")[0])) render();
}
async function writeCourse(course, entry) {
  if (!demoMode) {
    const existing = state.enrollments[course];
    await cloud.rest(existing ? "mahara_progress?student_id=eq."+cloud.id+"&course=eq."+course : "mahara_progress", {
      method:existing ? "PATCH" : "POST",
      body:existing ? {entry} : {student_id:cloud.id,course,entry}
    });
  }
  state.enrollments[course] = entry;
}
async function action(control, run, status = app.querySelector("#cloud-status")) {
  if (control.disabled) return;
  control.disabled = true;
  if (status) status.textContent = "";
  try { await run(); }
  catch (error) {
    if (status) status.textContent = error.name === "TimeoutError"
      ? "تأخر الاتصال. جرّب مرة ثانية."
      : error.status
        ? `تعذّر إكمال الطلب (${error.code || error.status}): ${error.message}`
        : "تعذّر الاتصال بخدمة التسجيل. تأكد من الإنترنت وأعد المحاولة.";
  } finally { control.disabled = false; }
}
const feedback = '<p id="cloud-status" class="muted" role="status"></p>';
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
const enrolled = course => state.enrollments[course.id];
const myCourses = () => courses.filter(enrolled);
const percent = course => Math.round(enrolled(course).done.length / course.topics.length * 100);
const watch = course => "watch/" + course.id + "/" + (enrolled(course)?.last || 0);
const badge = course => `<img class="course-icon" src="${course.id}.webp" alt="">`;
const button = (url, caption, style = "") => `<a class="button ${style}" href="#${url}">${caption}</a>`;
const progress = course => `<div class="split"><strong>تقدّم الدورة</strong><b>${percent(course)}%</b></div><progress max="100" value="${percent(course)}" aria-label="تقدّم الدورة"></progress>`;
const back = url => `<a href="#${url}" class="back">→ رجوع</a>`;
const icons = {
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
  settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="white"/><circle cx="15" cy="17" r="2" fill="white"/>',

  home:'<path d="M3 10 12 3l9 7v10H15v-6H9v6H3z"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  play:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2z"/>',
  bell:'<path d="M6 9a6 6 0 1 1 12 0c0 5 3 6 3 8H3c0-2 3-3 3-8zm4 11a2 2 0 0 0 4 0"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v5m8-5v5"/>',
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'
};
function drawIcons(root) {
  root.querySelectorAll("[data-icon]").forEach(node => {
    node.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[node.dataset.icon]}</svg>`;
  });
}
function searchField(value = "") {
  return `<div class="search"><span data-icon="search"></span><input id="query" type="search" aria-label="ابحث عن دورة" placeholder="ابحث عن دورة..." value="${escapeHtml(value)}"></div>`;
}
function catalogRow(course, personal = false) {
  return `<a class="card catalog-card" href="#${personal ? watch(course) : "detail/"+course.id}">${badge(course)}<div class="grow"><h3>${course.title}</h3>${personal ? progress(course) : `<div class="meta"><span>◷ المدة ${course.hours} ساعات</span><span class="pill">${course.level}</span></div>`}</div><span class="chevron" aria-hidden="true">‹</span></a>`;
}
function myList() {
  return myCourses().map(course => catalogRow(course, true)).join("") || `<p>اختار دورة حتى تبدأ التعلّم.</p>${button("courses","تصفّح الدورات")}`;
}
function title(label, sub = "") {
  return `<div class="intro"><h1><span class="title-mark">${label}</span></h1>${sub ? `<p class="muted">${sub}</p>` : ""}</div>`;
}
function render() {
  const [page, id, index] = (location.hash.slice(1) || "home").split("/");
  const course = courses.find(item => item.id === id);
  const current = {detail:"courses",enroll:"courses",watch:"mine",login:"account",signup:"account",reset:"account",edit:"account",certificates:"account",settings:"account"}[page] || page;
  document.querySelectorAll("nav a").forEach(link => {
    if (link.hash === "#"+current) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
  document.querySelector("header").hidden = ["login","signup","reset"].includes(page) || (page === "account" && !state.active);

  if (["academy","course","course-admin","course-requests"].includes(page)) {
    void renderCoursePortal(page,id);
  } else if (page === "admin") {
    renderAdmin();
  } else if (page === "enroll" && !demoMode && state.profile?.status !== "approved") {
    app.innerHTML = title("التسجيل بالدورة") + (state.active ? `<p>حالة حسابك: ${states[state.profile.status]}</p>${button("account","حسابي")}` : button("login","سجّل الدخول"));
  } else if (page === "courses") {
    const initial = sessionStorage.getItem("mahara-query") || "";
    sessionStorage.removeItem("mahara-query");
    app.innerHTML = `${title("الدورات","تعلّم مهارات عملية مطلوبة في الدراسة وسوق العمل")}<p>${button("academy","الدورات المنشورة")}</p>${searchField(initial)}<div class="filters" aria-label="تصنيف الدورات">${["الكل","أوفيس","تصميم"].map((name,i)=>`<button type="button" aria-pressed="${i===0}">${name}</button>`).join("")}</div><section id="results" aria-live="polite"></section>`;
    const filter = () => {
      const query = app.querySelector("#query").value.trim().toLowerCase();
      const category = app.querySelector('[aria-pressed="true"]').textContent;
      app.querySelector("#results").innerHTML = courses.filter(item => (category === "الكل" || item.type === category) && `${item.title} ${item.name} ${item.type}`.toLowerCase().includes(query)).map(item => catalogRow(item)).join("") || "<p>ماكو دورات تطابق بحثك.</p>";
    };
    app.querySelector("#query").oninput = filter;
    app.querySelectorAll(".filters button").forEach(item => item.onclick = () => {
      app.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed","false");
      item.setAttribute("aria-pressed","true");
      filter();
    });
    filter();
  } else if (page === "detail" && course) {
    app.innerHTML = `${back("courses")}${title("تفاصيل الدورة")}${id==="excel" ? '<img class="cover" src="excel-cover.webp" alt="أساسيات Excel">' : `<div class="hero cover-fallback">${badge(course)}<h2>${course.title}</h2></div>`}<h2>${course.name}</h2><p class="muted">دورة عملية لتعلّم ${course.title} خطوة بخطوة.</p><article class="panel row">${id==="excel" ? '<img class="avatar" src="trainer.webp" alt="">' : ""}<div><small>المدرّب</small><h3>${id==="excel" ? "أ. أحمد العبيدي" : "فريق مهارة"}</h3></div></article><div class="stats"><div class="panel">▶ <b>${course.topics.length} دروس</b><p>محتوى الدورة</p></div><div class="panel">◷ <b>${course.hours} ساعات</b><p>المدة الإجمالية</p></div></div><section class="panel"><h2>ماذا ستتعلّم؟</h2><ul class="checks">${course.topics.map(topic=>`<li>${topic}</li>`).join("")}</ul></section>${enrolled(course) ? button(watch(course),"تابع الدورة","full") : button("enroll/"+id,"سجّل بالدورة","full")}`;
  } else if (page === "enroll" && course) {
    app.innerHTML = `${back("detail/"+id)}${title("التسجيل بالدورة")}<div class="hero row">${badge(course)}<div><h2>${course.name}</h2><p>${course.hours} ساعات · ${course.level}</p></div></div><form><label>الاسم الكامل<input name="name" readonly value="${escapeHtml(state.profile?.name)}"></label><label>البريد الإلكتروني<input name="email" type="email" readonly value="${escapeHtml(state.profile?.email)}"></label><h2>جدول التعلّم</h2><p class="muted">اختار الجدول المناسب إلك.</p><div class="choices"><label><input name="plan" type="radio" value="weekly" checked><span>مجدول<br><small>خطة أسبوعية محددة</small></span></label><label><input name="plan" type="radio" value="flex"><span>مرن<br><small>تعلّم بأي وقت يناسبك</small></span></label></div><button class="full">تأكيد التسجيل</button></form>`;
    app.insertAdjacentHTML("beforeend",feedback);
    app.querySelector("form").onsubmit = event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      action(event.currentTarget.querySelector("button"),async () => {
        await writeCourse(id,{...(enrolled(course) || {done:[],last:0}),plan:data.get("plan")});
        location.hash = "mine";
      });
    };
  } else if (page === "watch" && course && enrolled(course)) {
    const lesson = Number(index);
    if (!Number.isInteger(lesson) || !course.topics[lesson]) { location.replace("#watch/"+id+"/0"); return; }
    const entry = enrolled(course);

    app.innerHTML = `${back("mine")}${title("الفيديوهات")}<video controls playsinline preload="metadata" ${id==="excel"?'poster="lesson-poster.webp"':""} src="preview.mp4" aria-label="فيديو معاينة"></video><div class="split"><div><h2>${course.topics[lesson]}</h2><p class="muted">فيديو تجريبي لمعاينة المشغّل.</p></div><button class="ghost" id="bookmark">${entry.bookmarks?.includes(lesson)?"محفوظ":"حفظ"}</button></div><div class="panel">${progress(course)}</div><section class="panel"><h2>دروس الدورة</h2>${course.topics.map((topic,i)=>`<a class="lesson" href="#watch/${id}/${i}" ${i===lesson?'aria-current="step"':""}><span class="pill">${entry.done.includes(i)?"✓":"▶"}</span><span>${i+1}. ${topic}</span></a>`).join("")}</section><button class="full" id="complete">${entry.done.includes(lesson) ? "إلغاء علامة الاكتمال" : "تم إكمال الدرس"}</button>`;
    app.insertAdjacentHTML("beforeend",feedback);
    app.querySelector("#complete").onclick = event => action(event.currentTarget,async () => {
      const done = entry.done.includes(lesson) ? entry.done.filter(item => item !== lesson) : [...entry.done,lesson];
      await writeCourse(id,{...entry,done,last:lesson});
      render();
    });
    app.querySelector("#bookmark").onclick = event => {
      const control = event.currentTarget;
      action(control,async () => {
        const list = entry.bookmarks || [];
        const bookmarks = list.includes(lesson) ? list.filter(item => item !== lesson) : [...list,lesson];
        await writeCourse(id,{...entry,bookmarks,last:lesson});
        render();
      });
    };
  } else if (page === "mine") {
    app.innerHTML = title("دوراتي","تابع الدروس وشوف نسبة التقدّم بكل دورة") + button("academy","الدورات المنشورة") + '<section id="course-memberships"></section>' + myList();
    if (state.active && !demoMode) void showCourseMemberships(app.querySelector("#course-memberships"));
  } else if (page === "schedule") {
    renderSchedule();
  } else if (page === "login" || page === "signup" || page === "reset" || (page === "account" && !state.active)) {
    renderLogin(page);
  } else if (page === "edit" && state.active) {
    renderProfileEditor();
  } else if (page === "certificates" && state.active) {
    const finished = myCourses().filter(item => percent(item) === 100);
    app.innerHTML = `${back("account")}${title("الشهادات")}${finished.map(item=>`<div class="panel"><h2>${item.name}</h2><p>إتمام الدورة · شهادة تجريبية</p></div>`).join("") || "<p>الدورات المكتملة تظهر هنا.</p>"}`;
  } else if (page === "settings" && state.active) {
    app.innerHTML = `${back("account")}${title("الإعدادات")}<div class="panel"><label class="row"><input id="reminders" type="checkbox" ${state.reminders!==false?"checked":""}> حفظ تذكيرات الجلسات في الجدول</label><button id="logout" class="ghost">تسجيل الخروج</button></div>`;
    app.querySelector("#reminders").onchange = event => { state.reminders = event.target.checked; save(); };
    app.querySelector("#logout").onclick = async () => {
      try { if (!demoMode) await cloud.logout(); } catch {}
      Object.assign(state,{active:false,profile:null,enrollments:{}});
      demoMode = false;
      admin = false;
      location.hash = "account";
    };
  } else if (page === "account") {
    const profile = state.profile;
    app.innerHTML = `${title("حسابي")}<article class="panel profile-card"><img class="avatar" src="avatar.webp" alt=""><div class="grow"><h2>${escapeHtml(profile.name)}</h2><p class="muted"><bdi>${escapeHtml(profile.email || profile.contact)}</bdi></p></div>${button("edit","تعديل بيانات الحساب")}</article><div class="panel"><b>الحالة: ${demoMode ? "تجريبي" : states[profile.status]}</b><p>${escapeHtml(profile.reason)}</p>${admin ? button("admin","إدارة حسابات الطلاب")+button("course-admin","إدارة الدورات")+button("course-admin/materials","إضافة فيديو أو ملف أو صورة") : ""}</div><h2>دوراتي المسجّل بها</h2>${myList()}<div class="actions"></div><a class="panel settings-link" href="#certificates"><h3>الشهادات ‹</h3><p class="muted">عرض الشهادات بعد إكمال الدورات</p></a><a class="panel settings-link" href="#settings"><h3>الإعدادات ‹</h3><p class="muted">إدارة تفضيلات التعلّم والحساب</p></a>`;
  } else {
    const last = [...myCourses()].sort((a,b)=>(enrolled(b).last || 0)-(enrolled(a).last || 0))[0];
    app.innerHTML = `<section class="home-hero"><div><h1>${state.active ? "أهلاً، "+escapeHtml(state.profile.name) : "تعلّم ويّا مهارة"}</h1><p>دورات عملية بالبرامج المكتبية والتصميم، خطوة بخطوة.</p><div class="actions">${button("academy","تصفّح الدورات المنشورة")} ${button(state.active?"mine":"login",state.active?"دوراتي":"تسجيل الدخول","ghost")}</div></div><img src="graduation.webp" alt=""></section>
      <form id="home-search">${searchField()}</form>
      ${last ? `<article class="panel resume-card"><h2>تابع التعلّم</h2><div class="row">${badge(last)}<div class="grow"><h3>${last.name}</h3>${progress(last)}</div>${button(watch(last),"متابعة")}</div></article>` : ""}
      <section class="home-section"><div class="split"><h2>الدورات المنشورة</h2><a href="#academy">عرض الكل ‹</a></div><div id="home-published" aria-live="polite"></div></section>
      <section class="home-section"><div class="split"><h2>دورات المعاينة</h2><a href="#courses">عرض الكل ‹</a></div><div class="grid home-grid">${courses.slice(0,3).map(item=>`<article class="card">${badge(item)}<h3>${item.title}</h3><p>${item.topics[0]}</p>${button("detail/"+item.id,"عرض الدورة","ghost")}</article>`).join("")}</div>${!last && !state.active ? '<button class="ghost demo-button" id="demo">جرّب بيانات المعاينة</button>' : ""}</section>`;
    void showHomeCourses(app.querySelector("#home-published"));
    const demo = app.querySelector("#demo");
    if (demo && state.active) demo.remove();
    else if (demo) demo.onclick = () => {
      demoMode = true;
      state.profile ||= {name:"طالب مهارة", email:"student@example.com"};
      state.active = true;
      state.enrollments.excel = {done:[0,1],last:2,plan:"weekly"};
      state.enrollments.word = {done:[0],last:1,plan:"flex"};
      render();
    };
    app.querySelector("#home-search").onsubmit = event => {
      event.preventDefault();
      sessionStorage.setItem("mahara-query",app.querySelector("#query").value);
      location.hash = "courses";
    };
  }
  drawIcons(app);
  renderQuickMenu();
}

const provinces = [
  "بغداد", "البصرة", "نينوى", "أربيل", "السليمانية", "دهوك", "كركوك",
  "الأنبار", "صلاح الدين", "ديالى", "واسط", "بابل", "كربلاء", "النجف",
  "القادسية", "المثنى", "ذي قار", "ميسان", "حلبجة"
];
const usernamePattern = /^[a-z0-9._-]{3,30}$/;
const aliasDomain = "@mahara-login.example.com";
function loginAlias(username) {
  const encoded = Array.from(username, char => char.charCodeAt(0).toString(16).padStart(2,"0")).join("");
  return "u"+encoded+aliasDomain;
}

const drawer = document.querySelector("#quick-menu");
function renderQuickMenu() {
  const slot = document.querySelector("#quick-menu-content");
  const member = state.active && !demoMode;
  const item = (route,label,icon) => `<a href="#${route}" class="drawer-link"><span data-icon="${icon}"></span>${label}</a>`;
  slot.innerHTML = `<div class="drawer-account"><strong>${member ? escapeHtml(state.profile.name) : "حسابي"}</strong><small>${member ? (admin ? "أدمن" : "طالب") : "ضيف"}</small></div>
    <div class="drawer-links">
    ${item(member?"account":"login",member?"حسابي":"تسجيل الدخول","user")}
    ${item("home","الرئيسية","home")}
    <details><summary>أقسام الدورات</summary>
      ${item("academy","الدورات المنشورة","layers")}
      ${item("courses","دورات المعاينة","play")}
    </details>
    ${item("mine","دوراتي وطلبات الانضمام","play")}
    ${item("schedule","جدول التعلّم","calendar")}
    ${member ? item("settings","الإعدادات","settings") : ""}
    ${admin && member ? '<h3>لوحة الإدارة</h3>'+item("admin","حسابات الطلاب","user")+item("course-admin","إدارة الدورات","layers")+item("course-admin/materials","إضافة فيديو أو ملف أو صورة","layers")+item("course-requests","طلبات الانضمام","bell") : ""}
    </div>`;
  drawIcons(slot);
}
document.querySelector("#open-menu").onclick = () => drawer.showModal();
drawer.addEventListener("click", event => {
  if (event.target.closest("a")) drawer.close();
  if (event.target === drawer) {
    const bounds = drawer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right) drawer.close();
  }
});
window.addEventListener("hashchange", () => {
  if (drawer.open) drawer.close();
});

async function showHomeCourses(target) {
  try {
    const rows = await cloud.publicRest("mahara_courses?order=created_at.desc&limit=3");
    if (!target.isConnected) return;
    target.innerHTML = rows.length
      ? `<div class="grid home-grid">${rows.map(row => `<article class="card"><h3>${escapeHtml(row.title)}</h3><p>${priceLabel(row.price_iqd)}</p>${button("course/"+row.id,"عرض الدورة","ghost")}</article>`).join("")}</div>`
      : '<p class="empty-courses">الدورات الجديدة تظهر هنا بعد نشرها.</p>';
  } catch {
    if (target.isConnected) target.textContent = "تعذّر تحميل الدورات المنشورة.";
  }
}

function renderProfileEditor() {
  const profile = state.profile;
  app.innerHTML = back("account") + title("تعديل بيانات الحساب");
  if (demoMode) {
    app.insertAdjacentHTML("beforeend", '<p class="notice">سجّل الدخول بحساب مهارة حتى تقدر تعدّل بياناتك.</p>');
    return;
  }
  app.insertAdjacentHTML("beforeend", `
    <form id="edit-profile" class="panel">
      <h2>الاسم والعنوان</h2>
      <label>الاسم الكامل<input name="name" value="${escapeHtml(profile.name)}" maxlength="120" required></label>
      <label>العنوان التفصيلي<input name="address" value="${escapeHtml(profile.address)}" maxlength="300" required></label>
      <button>حفظ التعديلات</button>
    </form>
    <form id="edit-password" class="panel">
      <h2>تغيير كلمة المرور</h2>
      <label>كلمة المرور الحالية<input name="current" type="password" autocomplete="current-password" required></label>
      <label>كلمة المرور الجديدة<input name="next" type="password" autocomplete="new-password" minlength="8" required></label>
      <label>تأكيد كلمة المرور الجديدة<input name="confirm" type="password" autocomplete="new-password" minlength="8" required></label>
      <button>تغيير كلمة المرور</button>
    </form>${feedback}`);
  const status = app.querySelector("#cloud-status");
  app.querySelector("#edit-profile").onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    action(form.querySelector("button"), async () => {
      const name = data.get("name").trim();
      const address = data.get("address").trim();
      if (!name || !address) {status.textContent = "اكتب الاسم والعنوان.";return;}
      const [updated] = await cloud.rest("rpc/mahara_edit_my_profile", {
        method:"POST",body:{p_name:name,p_address:address}
      });
      if (!updated) {status.textContent = "تعذّر العثور على ملف حسابك.";return;}
      Object.assign(profile,updated);
      form.elements.namedItem("name").value = updated.name;
      form.elements.namedItem("address").value = updated.address;
      status.textContent = "تم حفظ الاسم والعنوان.";
    });
  };
  app.querySelector("#edit-password").onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget;
    const {current,next,confirm} = Object.fromEntries(new FormData(form));
    action(form.querySelector("button"), async () => {
      if (next !== confirm) {status.textContent = "كلمتا المرور الجديدتان غير متطابقتين.";return;}
      if (next === current) {status.textContent = "اختار كلمة مرور جديدة مختلفة.";return;}
      await cloud.changePassword(current,next);
      form.reset();
      status.textContent = "تم تغيير كلمة المرور.";
    });
  };
}

function renderLogin(page) {
  const signup = page === "signup";
  const heading = signup ? "إنشاء حساب" : "تسجيل الدخول";
  const fields = signup ? `<label>الاسم الكامل<input name="name" maxlength="120" required></label><label>المعرّف<input name="username" minlength="3" maxlength="30" dir="ltr" autocomplete="username" required><small>أحرف إنجليزية وأرقام ورموز مثل . و _ و -</small></label><label>الهاتف<input name="phone" type="tel" required></label><label>المحافظة<select name="province" required><option value="" disabled selected>اختر المحافظة</option>${provinces.map(name=>`<option>${name}</option>`).join("")}</select></label><label>العنوان<input name="address" maxlength="300" required></label>` : "";
  const identity = signup
    ? '<label>البريد الإلكتروني (اختياري)<input name="email" type="email" autocomplete="email"></label>'
    : '<label>البريد الإلكتروني أو المعرّف<input name="identity" autocomplete="username" required></label>';
  app.innerHTML = `<div class="login-head"><img src="logo.webp" alt=""><h1>مهارة</h1></div><form class="panel login-form"><h2>${heading}</h2>${fields}${identity}<label class="password">كلمة المرور<input name="password" type="password" required minlength="8" autocomplete="${signup?"new-password":"current-password"}"><button type="button" id="reveal">إظهار</button></label>${signup?'<label>تأكيد كلمة المرور<input name="confirm" type="password" required autocomplete="new-password"></label>':""}<button class="full">${heading}</button><div class="actions">${button(signup?"login":"signup",signup?"تسجيل الدخول":"إنشاء حساب","ghost")}${button("home","دخول كضيف","ghost")}</div>${feedback}</form>`;
  app.querySelector("#reveal").onclick = event => {
    const field = app.querySelector('[name="password"]');
    field.type = field.type === "password" ? "text" : "password";
    event.currentTarget.textContent = field.type === "password" ? "إظهار" : "إخفاء";
  };
  app.querySelector("form").onsubmit = event => {
    event.preventDefault();
    const {email,identity,password,confirm,...metadata} = Object.fromEntries(new FormData(event.currentTarget));
    action(event.currentTarget.querySelector("button.full"),async () => {
      if (signup) {
        if (password !== confirm) {app.querySelector("#cloud-status").textContent = "كلمتا المرور غير متطابقتين.";return;}
        metadata.username = metadata.username.trim().toLowerCase();
        metadata.phone = metadata.phone.trim()
          .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
          .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
          .replace(/[\s()-]/g,"");
        if (!/^[+]?[0-9]{8,15}$/.test(metadata.phone)) {
          app.querySelector("#cloud-status").textContent = "اكتب رقم هاتف من 8 إلى 15 رقماً.";
          return;
        }
        if (!usernamePattern.test(metadata.username)) {
          app.querySelector("#cloud-status").textContent = "المعرّف من 3 إلى 30 حرفاً إنجليزياً أو رقماً أو أحد الرموز . _ -";
          return;
        }
        const contact = email.trim().toLowerCase();
        if (contact.endsWith(aliasDomain)) {
          app.querySelector("#cloud-status").textContent = "استخدم بريدك الشخصي أو اترك الحقل فارغاً.";
          return;
        }
        await cloud.signup(contact || loginAlias(metadata.username),password,metadata);
        app.querySelector("#cloud-status").textContent = "تم إنشاء حسابك. سجّل الدخول حتى تتابع حالة الطلب. التسجيل بالدورات يتفعّل بعد موافقة الأدمن.";
        return;
      }
      const login = identity.trim().toLowerCase();
      if (!login.includes("@") && !usernamePattern.test(login)) {
        app.querySelector("#cloud-status").textContent = "اكتب بريدك الإلكتروني أو المعرّف الصحيح.";
        return;
      }
      await cloud.login(login.includes("@") ? login : loginAlias(login),password);
      demoMode = false;
      await restoreAccount();
      if (location.hash === "#account") render();
      else location.hash = "account";
      void loadAdmin();
    });
  };
}

async function renderAdmin() {
  app.innerHTML = back("account") + title("إدارة حسابات الطلاب") + feedback;
  if (!admin) {app.querySelector("#cloud-status").textContent = "تحتاج صلاحية الأدمن.";return;}
  const status = app.querySelector("#cloud-status");
  status.textContent = "جاري تحميل الحسابات…";
  try {
    const rows = await cloud.rest("mahara_students?order=created_at.desc&limit=100");
    if (location.hash !== "#admin" || !status.isConnected) return;
    status.textContent = rows.length ? "" : "ماكو طلبات.";
    for (const row of rows) {
      const options = ["approved","rejected","suspended"].filter(item => item !== row.status);
      app.insertAdjacentHTML("beforeend",`<form class="panel"><h2>${escapeHtml(row.name)}</h2><p>${escapeHtml(row.username)} · ${escapeHtml(row.phone)} · ${escapeHtml(row.email)}</p><p>طالب · ${states[row.status]} · ${escapeHtml(row.reason)}</p><details><summary>تغيير حالة الحساب</summary><label>القرار<select name="status">${options.map(item=>`<option value="${item}">${states[item]}</option>`).join("")}</select></label><label>سبب الرفض أو الإيقاف<input name="reason" maxlength="500"></label><button>حفظ القرار</button></details></form>`);
      app.lastElementChild.onsubmit = event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        action(event.currentTarget.querySelector("button"),async () => {
          if (data.status !== "approved" && !data.reason.trim()) {status.textContent = "اكتب سبب الرفض أو الإيقاف.";return;}
          const changed = await cloud.rest("mahara_students?id=eq."+row.id+"&status=eq."+row.status,{method:"PATCH",body:data,prefer:"return=representation"});
          if (!changed.length) throw new Error("Stale decision");
          render();
        });
      };
    }
  } catch {status.textContent = "تعذّر تحميل الحسابات.";}
}

function renderSchedule() {
  const dayFormatter = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Baghdad",year:"numeric",month:"2-digit",day:"2-digit"});
  const fields = Object.fromEntries(dayFormatter.formatToParts().map(part => [part.type,part.value]));
  const today = new Date(Date.UTC(Number(fields.year),Number(fields.month)-1,Number(fields.day)));
  const start = new Date(today);
  start.setUTCDate(today.getUTCDate()-today.getUTCDay());
  const days = Array.from({length:7}, (_,index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate()+index);
    return date;
  });
  const formatter = new Intl.DateTimeFormat("ar-IQ",{timeZone:"UTC",weekday:"long"});
  const dateLabel = new Intl.DateTimeFormat("ar-IQ",{timeZone:"UTC",day:"numeric",month:"long"});
  const scheduled = myCourses().filter(item => enrolled(item).plan === "weekly");
  const sessions = scheduled.length ? scheduled : courses.slice(0,3);
  const completed = myCourses().reduce((total,item) => total + item.hours * percent(item)/100,0);
  state.sessionReminders ||= {};
  app.innerHTML = `${title("جدول التعلّم","خطتك الأسبوعية للدورات والجلسات")}<section class="panel"><div class="split"><b>هذا الأسبوع</b><span>${dateLabel.format(days[0])} – ${dateLabel.format(days[6])}</span></div><div class="week">${days.map(date=>`<span ${date.getTime()===today.getTime()?'aria-current="date"':""}>${formatter.format(date)}<strong>${date.getUTCDate()}</strong></span>`).join("")}</div></section><h2>الجلسات القادمة</h2>${sessions.map((item,i)=>`<article class="panel session-card">${badge(item)}<div class="grow"><span class="pill">جلسة تجريبية</span><h3>${item.title}</h3><p>${["الثلاثاء","الأربعاء","الخميس"][i%3]} · 7:00 مساءً بتوقيت بغداد</p><div class="actions">${button(enrolled(item)?watch(item):"detail/"+item.id,"عرض الدورة","ghost")}${state.reminders===false?"":`<label class="row"><input type="checkbox" data-reminder="${item.id}" ${state.sessionReminders[item.id]?"checked":""}> تذكير</label>`}</div></div></article>`).join("")}<p class="notice">التذكيرات محفوظة داخل الجدول في هذه المعاينة.</p><div class="panel split"><b>ساعات التعلّم المكتملة</b><span>${new Intl.NumberFormat("ar-IQ",{maximumFractionDigits:1}).format(completed)} ساعة</span></div>`;
  app.querySelectorAll("[data-reminder]").forEach(box => box.onchange = () => {
    state.sessionReminders[box.dataset.reminder] = box.checked;
    save();
  });
}

drawIcons(document);
window.addEventListener("hashchange", () => {
  render();
  window.scrollTo(0,0);
});
render();
cloud.restore().then(async restored => {
  if (!restored) return;
  await restoreAccount();
  if (!demoMode) render();
  void loadAdmin();
}).catch(() => {app.insertAdjacentHTML("afterbegin",'<p class="notice">تعذّر تحميل حسابك. جرّب تسجيل الدخول مرة ثانية.</p>');});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
