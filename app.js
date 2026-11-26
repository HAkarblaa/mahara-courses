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
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
const enrolled = course => state.enrollments[course.id];
const percent = course => Math.round(((enrolled(course)?.done.length || 0) / course.topics.length) * 100);
const badge = course => `<span class="badge" style="--accent:${course.color}">${course.mark}</span>`;
const button = (url, caption) => `<a class="button" href="#${url}">${caption}</a>`;
const cards = list => list.length ? `<div class="grid">${list.map(course => `<article class="card">${badge(course)}<h3>${course.title}</h3><p>${course.hours} ساعات · ${course.level}</p>${button("detail/"+course.id,"عرض الدورة")}</article>`).join("")}</div>` : "<p>ماكو دورات تطابق بحثك.</p>";
const progress = course => `<p>التقدّم ${percent(course)}٪</p><progress max="100" value="${percent(course)}" aria-label="تقدّم الدورة"></progress>`;
const myCourses = () => courses.filter(enrolled);
const myList = () => myCourses().map(course => `<article class="panel"><h2>${course.name}</h2>${progress(course)}<div class="actions">${button("watch/"+course.id+"/"+(enrolled(course).last || 0),"تابع الدروس")}</div></article>`).join("") || `<p>اختار دورة حتى تبدأ التعلّم.</p>${button("courses","تصفّح الدورات")}`;

function render() {
  const [page = "home", id, index] = (location.hash.slice(1) || "home").split("/");
  const course = courses.find(item => item.id === id);
  const current = { detail:"courses", enroll:"courses", watch:"mine", login:"account" }[page] || page;
  document.querySelectorAll("nav a").forEach(link => {
    if (link.hash === "#"+current) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });

  if (page === "courses") {
    app.innerHTML = `<h1>الدورات</h1><div class="panel"><label>ابحث عن دورة<input id="query" type="search" placeholder="Excel أو تصميم"></label><label>القسم<select id="category"><option>الكل</option><option>أوفيس</option><option>تصميم</option></select></label></div><section id="results" aria-live="polite"></section>`;
    const filter = () => {
      const query = document.querySelector("#query").value.trim().toLowerCase();
      const category = document.querySelector("#category").value;
      document.querySelector("#results").innerHTML = cards(courses.filter(item => (category === "الكل" || item.type === category) && `${item.title} ${item.name} ${item.type}`.toLowerCase().includes(query)));
    };
    document.querySelector("#query").oninput = filter;
    document.querySelector("#category").onchange = filter;
    filter();
  } else if (page === "detail" && course) {
    app.innerHTML = `<div class="hero">${badge(course)}<h1>${course.name}</h1><p>${course.hours} ساعات · ${course.topics.length} دروس · ${course.level}</p><span class="pill">المدرّب: فريق مهارة</span></div><section class="panel"><h2>ماذا ستتعلّم؟</h2><ul>${course.topics.map(topic=>`<li>${topic}</li>`).join("")}</ul></section>${enrolled(course) ? button("watch/"+id+"/"+(enrolled(course).last || 0),"تابع الدورة") : button("enroll/"+id,"سجّل بالدورة")}`;
  } else if (page === "enroll" && course) {
    app.innerHTML = `<h1>التسجيل بالدورة</h1><div class="hero">${badge(course)}<h2>${course.name}</h2><p>${course.hours} ساعات · ${course.level}</p></div><form class="panel"><label>الاسم الكامل<input name="name" required value="${escapeHtml(state.profile?.name || "")}"></label><label>البريد الإلكتروني<input name="email" type="email" required value="${escapeHtml(state.profile?.email || "")}"></label><label>طريقة التعلّم<select name="plan"><option value="flex">مرن — بأي وقت</option><option value="weekly">مجدول — خطة أسبوعية</option></select></label><button>تأكيد التسجيل</button></form>`;
    app.querySelector("form").onsubmit = event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      state.profile = {...state.profile, name:data.get("name"), email:data.get("email")};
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
    app.innerHTML = `<h1>الفيديوهات</h1><article class="panel"><h2>${course.topics[lesson]}</h2><video controls preload="metadata" src="media/preview.mp4" aria-label="فيديو معاينة"></video><p class="muted">فيديو معاينة للمشغّل. أضف فيديو الدرس الفعلي قبل نشر الدورة.</p><button id="complete">${entry.done.includes(lesson) ? "إلغاء علامة الاكتمال" : "تم إكمال الدرس"}</button></article><section class="panel">${progress(course)}<h2>دروس الدورة</h2>${course.topics.map((topic,i)=>`<a class="lesson" href="#watch/${id}/${i}" ${i===lesson?'aria-current="step"':""}>${entry.done.includes(i)?"✓":"▶"} ${topic}</a>`).join("")}</section>`;
    document.querySelector("#complete").onclick = () => {
      entry.done = entry.done.includes(lesson) ? entry.done.filter(item => item !== lesson) : [...entry.done,lesson];
      save();
      render();
    };
  } else if (page === "mine") {
    app.innerHTML = `<h1>دوراتي</h1>${myList()}`;
  } else if (page === "schedule") {
    const scheduled = myCourses().filter(item => enrolled(item).plan === "weekly");
    app.innerHTML = `<h1>جدول التعلّم</h1><section class="hero"><h2>الخطة الأسبوعية</h2><p>موعد مقترح للتعلّم كل ثلاثاء الساعة ٧ مساءً بتوقيت بغداد.</p></section>${scheduled.map(item=>`<article class="panel"><h2>${item.name}</h2><p>الثلاثاء · ٧:٠٠ مساءً</p>${button("watch/"+item.id+"/"+enrolled(item).last,"افتح الدروس")}</article>`).join("") || "<p>اختار الخطة الأسبوعية عند التسجيل حتى تظهر الدورة هنا.</p>"}`;
  } else if (page === "login" || (page === "account" && !state.active)) {
    app.innerHTML = `<div class="hero"><h1>تسجيل الدخول</h1><p>جرّب الحساب المحلي بالبريد أو رقم الهاتف. استخدم بيانات تجريبية.</p></div><form class="panel"><label>البريد أو رقم الهاتف<input name="contact" autocomplete="off" required></label><button>دخول تجريبي</button></form>`;
    app.querySelector("form").onsubmit = event => {
      event.preventDefault();
      const contact = new FormData(event.currentTarget).get("contact").trim();
      if (!contact) return;
      state.profile ||= {name:"طالب مهارة"};
      state.profile.contact = contact;
      if (contact.includes("@")) state.profile.email = contact;
      state.active = true;
      save();
      if (location.hash === "#account") render();
      else location.hash = "account";
    };
  } else if (page === "account") {
    const profile = state.profile;
    const finished = myCourses().filter(item => percent(item) === 100);
    app.innerHTML = `<h1>حسابي</h1><form class="panel"><h2>الملف الشخصي</h2><label>الاسم<input name="name" required value="${escapeHtml(profile.name)}"></label><label>البريد الإلكتروني<input name="email" type="email" value="${escapeHtml(profile.email || "")}"></label><div class="actions"><button>حفظ التعديلات</button><button type="button" class="ghost" id="logout">تسجيل الخروج</button></div><p id="status" role="status"></p></form><section class="panel"><h2>إنجازاتي</h2><p>${finished.length ? finished.map(item=>item.name).join("، ") : "الدورات المكتملة تظهر هنا."}</p></section><h2>الدورات المسجّل بيها</h2>${myList()}`;
    app.querySelector("form").onsubmit = event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      Object.assign(profile,{name:data.get("name"),email:data.get("email")});
      save();
      document.querySelector("#status").textContent = "تم الحفظ.";
    };
    document.querySelector("#logout").onclick = () => { state.active = false; save(); render(); };
  } else {
    const last = myCourses()[0];
    app.innerHTML = `<div class="hero"><h1>${state.active ? "أهلاً "+escapeHtml(state.profile.name) : "تعلّم ويّا مهارة"}</h1><p>Excel وWord وPhotoshop وغيرها، خطوة بخطوة.</p><div class="actions">${button("courses","استكشف الدورات")} ${state.active ? "" : button("login","تسجيل الدخول")}</div></div>${last ? `<article class="panel"><h2>تابع التعلّم</h2><p>${last.name}</p>${progress(last)}<div class="actions">${button("watch/"+last.id+"/"+enrolled(last).last,"كمّل الدرس")}</div></article>` : ""}<h2>الدورات المميزة</h2>${cards(courses.slice(0,3))}`;
  }
}

window.addEventListener("hashchange", render);
render();
