"use strict";

const courses = [
  { id:"excel", title:"Excel", name:"أساسيات Excel", mark:"X", color:"#127849", type:"أوفيس", hours:4, level:"مبتدئ", topics:["واجهة Excel وإدخال البيانات","تنسيق الجداول والخلايا","الدوال SUM وAVERAGE","إنشاء المخططات البيانية"] },
  { id:"word", title:"Word", name:"الكتابة والتنسيق في Word", mark:"W", color:"#1955af", type:"أوفيس", hours:3, level:"مبتدئ", topics:["إنشاء مستند جديد","تنسيق النص والعناوين","إدراج الصور والجداول"] },
  { id:"photoshop", title:"Photoshop", name:"التصميم في Photoshop", mark:"Ps", color:"#06365f", type:"تصميم", hours:8, level:"متوسط", topics:["واجهة Photoshop","الطبقات والأقنعة","تصدير الصور"] },
  { id:"powerpoint", title:"PowerPoint", name:"العروض في PowerPoint", mark:"P", color:"#b13a25", type:"أوفيس", hours:3, level:"مبتدئ", topics:["إنشاء عرض","تنسيق الشرائح","تقديم العرض"] },
  { id:"canva", title:"Canva", name:"التصميم في Canva", mark:"C", color:"#6051be", type:"تصميم", hours:5, level:"مبتدئ", topics:["اختيار قالب","تخصيص التصميم","تنزيل النتيجة"] }
];

const app = document.querySelector("#app");
const key = "mahara-preview-v1";
const state = JSON.parse(localStorage.getItem(key) || '{"profile":null,"enrollments":{},"active":false}');
const save = () => localStorage.setItem(key, JSON.stringify(state));
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
const enrolled = course => state.enrollments[course.id];
const myCourses = () => courses.filter(enrolled);
const percent = course => Math.round(enrolled(course).done.length / course.topics.length * 100);
const watch = course => "watch/" + course.id + "/" + (enrolled(course)?.last || 0);
const badge = course => `<img class="course-icon" src="assets/${course.id}.webp" alt="">`;
const button = (url, caption, style = "") => `<a class="button ${style}" href="#${url}">${caption}</a>`;
const progress = course => `<div class="split"><strong>تقدّم الدورة</strong><b>${percent(course)}%</b></div><progress max="100" value="${percent(course)}" aria-label="تقدّم الدورة"></progress>`;
const back = url => `<a href="#${url}" class="back">→ رجوع</a>`;
const icons = {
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
function setProfile(data) {
  state.profile = {...state.profile, name:data.get("name"), email:data.get("email")};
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

  if (page === "courses") {
    const initial = sessionStorage.getItem("mahara-query") || "";
    sessionStorage.removeItem("mahara-query");
    app.innerHTML = `${title("الدورات","تعلّم مهارات عملية مطلوبة في الدراسة وسوق العمل")}${searchField(initial)}<div class="filters" aria-label="تصنيف الدورات">${["الكل","أوفيس","تصميم"].map((name,i)=>`<button type="button" aria-pressed="${i===0}">${name}</button>`).join("")}</div><section id="results" aria-live="polite"></section>`;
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
    app.innerHTML = `${back("courses")}${title("تفاصيل الدورة")}${id==="excel" ? '<img class="cover" src="assets/excel-cover.webp" alt="أساسيات Excel">' : `<div class="hero cover-fallback">${badge(course)}<h2>${course.title}</h2></div>`}<h2>${course.name}</h2><p class="muted">دورة عملية لتعلّم ${course.title} خطوة بخطوة.</p><article class="panel row">${id==="excel" ? '<img class="avatar" src="assets/trainer.webp" alt="">' : ""}<div><small>المدرّب</small><h3>${id==="excel" ? "أ. أحمد العبيدي" : "فريق مهارة"}</h3></div></article><div class="stats"><div class="panel">▶ <b>${course.topics.length} دروس</b><p>محتوى الدورة</p></div><div class="panel">◷ <b>${course.hours} ساعات</b><p>المدة الإجمالية</p></div></div><section class="panel"><h2>ماذا ستتعلّم؟</h2><ul class="checks">${course.topics.map(topic=>`<li>${topic}</li>`).join("")}</ul></section>${enrolled(course) ? button(watch(course),"تابع الدورة","full") : button("enroll/"+id,"سجّل بالدورة","full")}`;
  } else if (page === "enroll" && course) {
    app.innerHTML = `${back("detail/"+id)}${title("التسجيل بالدورة")}<div class="hero row">${badge(course)}<div><h2>${course.name}</h2><p>${course.hours} ساعات · ${course.level}</p></div></div><form><label>الاسم الكامل<input name="name" required value="${escapeHtml(state.profile?.name)}"></label><label>البريد الإلكتروني<input name="email" type="email" required value="${escapeHtml(state.profile?.email)}"></label><h2>جدول التعلّم</h2><p class="muted">اختار الجدول المناسب إلك.</p><div class="choices"><label><input name="plan" type="radio" value="weekly" checked><span>مجدول<br><small>خطة أسبوعية محددة</small></span></label><label><input name="plan" type="radio" value="flex"><span>مرن<br><small>تعلّم بأي وقت يناسبك</small></span></label></div><button class="full">تأكيد التسجيل</button></form>`;
    app.querySelector("form").onsubmit = event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      setProfile(data);
      state.active = true;
      state.enrollments[id] = {...(enrolled(course) || {done:[], last:0}), plan:data.get("plan")};
      save();
      location.hash = "mine";
    };
  } else if (page === "watch" && course && enrolled(course)) {
    const lesson = Number(index);
    if (!Number.isInteger(lesson) || !course.topics[lesson]) { location.replace("#watch/"+id+"/0"); return; }
    const entry = enrolled(course);
    entry.last = lesson;
    save();
    app.innerHTML = `${back("mine")}${title("الفيديوهات")}<video controls playsinline preload="metadata" ${id==="excel"?'poster="assets/lesson-poster.webp"':""} src="media/preview.mp4" aria-label="فيديو معاينة"></video><div class="split"><div><h2>${course.topics[lesson]}</h2><p class="muted">فيديو تجريبي لمعاينة المشغّل.</p></div><button class="ghost" id="bookmark">${entry.bookmarks?.includes(lesson)?"محفوظ":"حفظ"}</button></div><div class="panel">${progress(course)}</div><section class="panel"><h2>دروس الدورة</h2>${course.topics.map((topic,i)=>`<a class="lesson" href="#watch/${id}/${i}" ${i===lesson?'aria-current="step"':""}><span class="pill">${entry.done.includes(i)?"✓":"▶"}</span><span>${i+1}. ${topic}</span></a>`).join("")}</section><button class="full" id="complete">${entry.done.includes(lesson) ? "إلغاء علامة الاكتمال" : "تم إكمال الدرس"}</button>`;
    app.querySelector("#complete").onclick = () => {
      entry.done = entry.done.includes(lesson) ? entry.done.filter(item => item !== lesson) : [...entry.done,lesson];
      save();
      render();
    };
    app.querySelector("#bookmark").onclick = event => {
      const list = entry.bookmarks || [];
      entry.bookmarks = list.includes(lesson) ? list.filter(item => item !== lesson) : [...list,lesson];
      event.currentTarget.textContent = entry.bookmarks.includes(lesson) ? "محفوظ" : "حفظ";
      save();
    };
  } else if (page === "mine") {
    app.innerHTML = title("دوراتي","تابع الدروس وشوف نسبة التقدّم بكل دورة") + myList();
  } else if (page === "schedule") {
    renderSchedule();
  } else if (page === "login" || page === "signup" || page === "reset" || (page === "account" && !state.active)) {
    renderLogin(page);
  } else if (page === "edit" && state.active) {
    app.innerHTML = `${back("account")}${title("تعديل الملف الشخصي")}<form class="panel"><label>الاسم الكامل<input name="name" required value="${escapeHtml(state.profile.name)}"></label><label>البريد الإلكتروني<input name="email" type="email" value="${escapeHtml(state.profile.email)}"></label><button class="full">حفظ التعديلات</button></form>`;
    app.querySelector("form").onsubmit = event => {
      event.preventDefault();
      setProfile(new FormData(event.currentTarget));
      save();
      location.hash = "account";
    };
  } else if (page === "certificates" && state.active) {
    const finished = myCourses().filter(item => percent(item) === 100);
    app.innerHTML = `${back("account")}${title("الشهادات")}${finished.map(item=>`<div class="panel"><h2>${item.name}</h2><p>إتمام الدورة · شهادة تجريبية</p></div>`).join("") || "<p>الدورات المكتملة تظهر هنا.</p>"}`;
  } else if (page === "settings" && state.active) {
    app.innerHTML = `${back("account")}${title("الإعدادات")}<div class="panel"><label class="row"><input id="reminders" type="checkbox" ${state.reminders!==false?"checked":""}> حفظ تذكيرات الجلسات في الجدول</label><button id="logout" class="ghost">تسجيل الخروج</button></div>`;
    app.querySelector("#reminders").onchange = event => { state.reminders = event.target.checked; save(); };
    app.querySelector("#logout").onclick = () => { state.active = false; save(); location.hash = "account"; };
  } else if (page === "account") {
    const profile = state.profile;
    app.innerHTML = `${title("حسابي")}<article class="panel profile-card"><img class="avatar" src="assets/avatar.webp" alt=""><div class="grow"><h2>${escapeHtml(profile.name)}</h2><p class="muted"><bdi>${escapeHtml(profile.email || profile.contact)}</bdi></p></div>${button("edit","تعديل الملف الشخصي")}</article><h2>دوراتي المسجّل بها</h2>${myList()}<div class="actions"></div><a class="panel settings-link" href="#certificates"><h3>الشهادات ‹</h3><p class="muted">عرض الشهادات بعد إكمال الدورات</p></a><a class="panel settings-link" href="#settings"><h3>الإعدادات ‹</h3><p class="muted">إدارة تفضيلات التعلّم والحساب</p></a>`;
  } else {
    const last = [...myCourses()].sort((a,b)=>(enrolled(b).last || 0)-(enrolled(a).last || 0))[0];
    app.innerHTML = `<div class="welcome row"><div><h1>${state.active ? "أهلاً، "+escapeHtml(state.profile.name) : "أهلاً بيك بمهارة"}</h1><p class="muted">جاهز تكمل تعلّمك اليوم؟</p></div><img src="assets/graduation.webp" alt=""></div><form id="home-search">${searchField()}</form><article class="panel"><h2>تابع التعلّم</h2>${last ? `<div class="row">${badge(last)}<div class="grow"><h3>${last.name}</h3>${progress(last)}</div>${button(watch(last),"متابعة")}</div>` : `<p>ابدأ أول دورة أو عاين حساباً بدورات وتقدّم تجريبي.</p><div class="actions">${button("courses","استكشف الدورات")}<button class="ghost" id="demo">جرّب البيانات</button></div>`}</article><div class="split"><h2>★ الدورات المميزة</h2><a href="#courses">عرض الكل ‹</a></div><section class="grid">${courses.slice(0,3).map(item=>`<article class="card">${badge(item)}<h3>${item.title}</h3><p>${item.topics[0]}</p>${button("detail/"+item.id,"عرض الدورة")}</article>`).join("")}</section>`;
    const demo = app.querySelector("#demo");
    if (demo) demo.onclick = () => {
      state.profile ||= {name:"طالب مهارة", email:"student@example.com"};
      state.active = true;
      state.enrollments.excel = {done:[0,1],last:2,plan:"weekly"};
      state.enrollments.word = {done:[0],last:1,plan:"flex"};
      save();
      render();
    };
    app.querySelector("#home-search").onsubmit = event => {
      event.preventDefault();
      sessionStorage.setItem("mahara-query",app.querySelector("#query").value);
      location.hash = "courses";
    };
  }
  drawIcons(app);
}

function renderLogin(page) {
  const signup = page === "signup";
  const reset = page === "reset";
  const heading = signup ? "إنشاء حساب" : reset ? "استرجاع كلمة المرور" : "تسجيل الدخول";
  app.innerHTML = `<div class="login-head"><img src="assets/logo.webp" alt=""><h1>مهارة</h1><p class="muted">منصة التعليم والتطوير في العراق</p></div><form class="panel login-form"><h2>${heading}</h2><p class="muted">معاينة محلية. استخدم بيانات تجريبية.</p>${signup?'<label>الاسم الكامل<input name="name" required></label>':""}<label>البريد الإلكتروني أو رقم الهاتف<input name="contact" required autocomplete="off"></label>${reset?"":'<label class="password">كلمة مرور تجريبية<input name="password" type="password" required autocomplete="off"><button type="button" id="reveal">إظهار</button></label>'}<button class="full">${signup?"إنشاء حساب تجريبي":reset?"متابعة":"دخول"}</button><div class="actions">${page==="login"||page==="account" ? `${button("signup","إنشاء حساب","ghost")}<a href="#reset">نسيت كلمة المرور؟</a>` : '<a href="#login">رجوع لتسجيل الدخول</a>'}</div><p id="login-status" role="status"></p></form>`;
  const reveal = app.querySelector("#reveal");
  if (reveal) reveal.onclick = () => {
    const field = app.querySelector('[name="password"]');
    field.type = field.type === "password" ? "text" : "password";
    reveal.textContent = field.type === "password" ? "إظهار" : "إخفاء";
  };
  app.querySelector("form").onsubmit = event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (reset) {
      app.querySelector("#login-status").textContent = "بالنسخة التجريبية، تكدر ترجع وتدخل بأي كلمة مرور تجريبية.";
      return;
    }
    const contact = data.get("contact").trim();
    if (!contact) return;
    state.profile ||= {name:"طالب مهارة"};
    state.profile.name = data.get("name")?.trim() || state.profile.name;
    state.profile.contact = contact;
    if (contact.includes("@")) state.profile.email = contact;
    state.active = true;
    save();
    if (page === "account") render();
    else location.hash = "account";
  };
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
