"use strict";

const materialTypes = {text:"كتابة",video:"فيديو",audio:"صوت",image:"صورة",file:"ملف"};
const materialExtensions = {
  video:{"video/mp4":"mp4","video/webm":"webm"},
  audio:{"audio/mpeg":"mp3","audio/wav":"wav","audio/ogg":"ogg","audio/mp4":"m4a"},
  image:{"image/jpeg":"jpg","image/png":"png","image/webp":"webp"},
  file:{
    "application/pdf":"pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document":"docx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":"xlsx",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation":"pptx"
  }
};
const joinStates = {pending:"بانتظار المراجعة",approved:"مقبول",rejected:"مرفوض"};
const priceLabel = value => value ? new Intl.NumberFormat("en-IQ").format(value)+" د.ع" : "مجانية";

async function renderCoursePortal(page,id) {
  app.innerHTML = back("courses") + title({
    academy:"الدورات المنشورة",course:"تفاصيل الدورة","course-admin":"إدارة الدورات","course-requests":"طلبات الانضمام"
  }[page]) + '<section id="course-view"><p role="status">جاري التحميل…</p></section>';
  const view = app.querySelector("#course-view");
  if (page.startsWith("course-") && !admin) {
    view.textContent = "تحتاج صلاحية الأدمن.";
    return;
  }
  const query = "mahara_courses?order=created_at.desc";
  try {
    if (page === "academy") {
      const rows = await cloud.publicRest(query);
      if (!view.isConnected) return;
      view.innerHTML = rows.map(row => `<article class="panel"><h2>${escapeHtml(row.title)}</h2><p>${escapeHtml(row.description)}</p><p>${priceLabel(row.price_iqd)}</p>${button("course/"+row.id,"عرض الدورة")}</article>`).join("") || "<p>الدورات المنشورة تظهر هنا.</p>";
    } else if (page === "course") {
      if (!/^[0-9a-f-]{36}$/i.test(id || "")) {view.textContent = "الدورة غير متاحة.";return;}
      await showCourse(view,id);
    } else if (page === "course-admin") {
      const rows = await cloud.rest(query);
      if (view.isConnected) showCourseAdmin(view,rows,id === "materials");
    } else {
      const rows = await cloud.rest("mahara_join_requests?select=*,mahara_courses(title),mahara_students(name,username)&status=eq.pending&order=created_at.asc&limit=100");
      if (view.isConnected) showCourseRequests(view,rows);
    }
  } catch {
    view.textContent = "تعذّر تحميل الدورات. تحقق من الاتصال بخادم مهارة.";
  }
}

async function showCourse(view,id) {
  const [course] = await cloud.publicRest("mahara_courses?id=eq."+id);
  if (!course) {view.textContent = "الدورة غير متاحة.";return;}
  const signedIn = state.active && !demoMode;
  const [join] = signedIn ? await cloud.rest("mahara_join_requests?course_id=eq."+id+"&student_id=eq."+cloud.id) : [];
  if (!view.isConnected) return;
  view.innerHTML = `<article class="panel"><h2>${escapeHtml(course.title)}</h2><p>${escapeHtml(course.description)}</p><b>${priceLabel(join?.price_iqd ?? course.price_iqd)}</b></article>${feedback}`;
  if (join) {
    view.insertAdjacentHTML("beforeend",`<p>طلب الانضمام: <b>${joinStates[join.status]}</b></p><p>${escapeHtml(join.note)}</p>`);
  } else if (!signedIn) {
    view.insertAdjacentHTML("beforeend",button("login","سجّل الدخول حتى تطلب الانضمام"));
  } else if (state.profile.status !== "approved") {
    view.insertAdjacentHTML("beforeend",'<p>تحتاج موافقة الأدمن على حسابك قبل تقديم الطلب.</p>');
  } else {
    if (course.price_iqd) view.insertAdjacentHTML("beforeend",'<p>الدورة مدفوعة. الأدمن يؤكد الدفع قبل قبول الطلب.</p>');
    view.insertAdjacentHTML("beforeend",'<button id="course-join">قدّم طلب انضمام</button>');
    view.querySelector("#course-join").onclick = event => action(event.currentTarget,async () => {
      await cloud.rest("mahara_join_requests",{method:"POST",body:{course_id:id,student_id:cloud.id}});
      render();
    });
  }
  if (join?.status !== "approved" && !admin) return;
  const items = await cloud.rest("mahara_course_items?course_id=eq."+id+"&order=position.asc,id.asc");
  if (!view.isConnected) return;
  view.insertAdjacentHTML("beforeend","<h2>محتوى الدورة</h2>");
  if (!items.length) view.insertAdjacentHTML("beforeend","<p>ماكو مواد مضافة بعد.</p>");
  for (const item of items) {
    const card = document.createElement("article");
    card.className = "panel";
    card.innerHTML = `<h3>${escapeHtml(item.title)}</h3><p>${materialTypes[item.kind]}</p>`;
    view.append(card);
    if (item.kind === "text") {
      const copy = document.createElement("p");
      copy.style.whiteSpace = "pre-wrap";
      copy.textContent = item.content;
      card.append(copy);
      addMaterialInteractions(card,item.id);
      continue;
    }
    const load = document.createElement("button");
    load.textContent = "افتح المادة";
    card.append(load);
    const reactions = addMaterialInteractions(card,item.id);
    load.onclick = () => action(load,async () => {
      const url = await cloud.signMaterial(item.object_path);
      if (item.kind === "file") {
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "فتح الملف";
        reactions.before(link);
      } else {
        const media = document.createElement(item.kind === "image" ? "img" : item.kind);
        media.src = url;
        media.style.maxWidth = "100%";
        if (item.kind === "image") media.alt = item.title;
        else media.controls = true;
        reactions.before(media);
      }
      load.remove();
    });
  }
}

function showCourseAdmin(view,rows,openMaterials) {
  view.innerHTML = `${button("course-requests","طلبات الانضمام")}
    ${rows.length ? '<button type="button" id="show-materials">إضافة فيديو أو ملف أو صورة</button>' : '<p>أضف دورة أولاً حتى ترفع مادة إلها.</p>'}<form id="new-course" class="panel">
    <h2>أضف دورة</h2>
    <label>الاسم<input name="title" required maxlength="120"></label>
    <label>الوصف<textarea name="description" required maxlength="2000"></textarea></label>
    <label>السعر بالدينار العراقي (0 للمجانية)<input name="price" type="number" min="0" max="2147483647" value="0" required></label>
    <button>حفظ مسودة</button></form>${feedback}
    ${rows.map(row=>`<article class="panel"><h2>${escapeHtml(row.title)}</h2><p>${priceLabel(row.price_iqd)} · ${row.published?"منشورة":"مسودة"}</p><button data-publish="${row.id}">${row.published?"إلغاء النشر":"نشر الدورة"}</button> ${row.published?button("course/"+row.id,"عرض الدورة","ghost"):""}</article>`).join("")}
    ${rows.length ? `<form id="new-material" class="panel"><h2>أضف مادة للدورة</h2><p>اختار دورة ونوع المادة، ثم ارفع الملف.</p><p id="material-status" role="status" aria-live="polite"></p>
    <label>الدورة<select name="course">${rows.map(row=>`<option value="${row.id}">${escapeHtml(row.title)}</option>`).join("")}</select></label>
    <label>اسم المادة<input name="title" required maxlength="120"></label>
    <label>الترتيب<input name="position" type="number" value="1" min="1" max="2147483647" required></label>
    <label>النوع<select name="kind">${Object.entries(materialTypes).map(([key,name])=>`<option value="${key}">${name}</option>`).join("")}</select></label>
    <label id="material-text">النص<textarea name="content" maxlength="30000"></textarea></label>
    <label id="material-file" hidden>اختر الملف (إلى 50 MiB)<input name="asset" type="file"></label>
    <button>إضافة المادة</button></form>` : ""}`;
  const courseForm = view.querySelector("#new-course");
  courseForm.onsubmit = event => {
    event.preventDefault();
    const data = new FormData(courseForm);
    action(courseForm.querySelector("button"),async () => {
      await cloud.rest("mahara_courses",{method:"POST",body:{
        title:data.get("title").trim(),description:data.get("description").trim(),price_iqd:Number(data.get("price"))
      }});
      render();
    });
  };
  for (const control of view.querySelectorAll("[data-publish]")) {
    control.onclick = () => action(control,async () => {
      const row = rows.find(item => item.id === control.dataset.publish);
      await cloud.rest("mahara_courses?id=eq."+row.id,{method:"PATCH",body:{published:!row.published}});
      render();
    });
  }
  const form = view.querySelector("#new-material");
  if (!form) return;
  const showMaterials = () => {
    form.scrollIntoView({block:"start"});
    form.elements.namedItem("course").focus({preventScroll:true});
  };
  view.querySelector("#show-materials").onclick = showMaterials;
  if (openMaterials) showMaterials();
  const kind = form.elements.namedItem("kind");
  const asset = form.elements.namedItem("asset");
  const content = form.elements.namedItem("content");
  function syncFields() {
    const textMode = kind.value === "text";
    form.querySelector("#material-text").hidden = !textMode;
    form.querySelector("#material-file").hidden = textMode;
    asset.disabled = textMode;
    content.disabled = !textMode;
    asset.required = !textMode;
    content.required = textMode;
    const supported = materialExtensions[kind.value] || {};
    asset.accept = [...Object.keys(supported), ...Object.values(supported).map(ext => "." + ext), ...(kind.value === "image" ? [".jpeg"] : [])].join(",");
  }
  kind.onchange = syncFields;
  syncFields();
  form.onsubmit = event => {
    event.preventDefault();
    const data = new FormData(form);
    const status = view.querySelector("#material-status");
    action(form.querySelector("button"),async () => {
      const item = {course_id:data.get("course"),title:data.get("title").trim(),position:Number(data.get("position")),kind:data.get("kind")};
      if (!item.title) {status.textContent = "اكتب اسم المادة.";return;}
      if (item.kind === "text") {
        item.content = data.get("content").trim();
        if (!item.content) {status.textContent = "اكتب نص المادة.";return;}
      } else {
        const file = data.get("asset");
        const supported = materialExtensions[item.kind];
        let extension = supported[file.type];
        if (!extension && (!file.type || file.type === "application/octet-stream")) {
          const suffix = file.name.split(".").at(-1).toLowerCase().replace(/^jpeg$/, "jpg");
          if (Object.values(supported).includes(suffix)) extension = suffix;
        }
        if (!extension || !file.size || file.size > 52_428_800) {
          status.textContent = "اختار ملفاً بالنوع المناسب وحجمه لا يتجاوز 50 MiB.";
          status.scrollIntoView({block:"nearest"});
          return;
        }
        item.object_path = item.course_id+"/"+crypto.randomUUID()+"."+extension;
        status.textContent = "جاري رفع الملف…";
        await cloud.uploadMaterial(item.object_path,file);
      }
      try { await cloud.rest("mahara_course_items",{method:"POST",body:item}); }
      catch (error) {
        if (item.object_path && error.status) await cloud.deleteMaterial(item.object_path).catch(() => {});
        throw error;
      }
      form.reset();
      form.elements.namedItem("course").value = item.course_id;
      syncFields();
      status.textContent = "تمت إضافة المادة.";
      status.scrollIntoView({block:"nearest"});
    }, status);
  };
}

function showCourseRequests(view,rows) {
  view.innerHTML = button("course-admin","رجوع لإدارة الدورات","ghost") + feedback +
    (rows.length ? "" : '<p>ماكو طلبات انضمام بانتظار المراجعة.</p>');
  for (const row of rows) {
    view.insertAdjacentHTML("beforeend",`<form class="panel"><h2>${escapeHtml(row.mahara_courses?.title)}</h2><p>${escapeHtml(row.mahara_students?.name)} · ${escapeHtml(row.mahara_students?.username)}</p><p>${priceLabel(row.price_iqd)}</p>
    ${row.price_iqd ? '<label class="row"><input name="paid" type="checkbox"> استلمت الدفع</label>' : ""}
    <label>ملاحظة للطالب<input name="note" maxlength="500"></label>
    <div class="actions"><button value="approved">قبول</button><button value="rejected" class="ghost">رفض</button></div></form>`);
    const form = view.lastElementChild;
    form.onsubmit = event => {
      event.preventDefault();
      const decision = event.submitter;
      const data = new FormData(form);
      action(decision,async () => {
        const approved = decision.value === "approved";
        if (approved && row.price_iqd && !data.has("paid")) {
          view.querySelector("#cloud-status").textContent = "أكد استلام الدفع قبل قبول الدورة المدفوعة.";
          return;
        }
        const changed = await cloud.rest("mahara_join_requests?id=eq."+row.id+"&status=eq.pending",{
          method:"PATCH",prefer:"return=representation",
          body:{status:decision.value,payment_confirmed:approved && data.has("paid"),note:data.get("note").trim()}
        });
        if (!changed.length) {render();return;}
        render();
      });
    };
  }
}

async function showCourseMemberships(view) {
  try {
    const rows = await cloud.rest("mahara_join_requests?select=course_id,status,mahara_courses(title)&student_id=eq."+cloud.id+"&order=created_at.desc");
    if (!view.isConnected || !rows.length) return;
    view.innerHTML = "<h2>طلبات الانضمام</h2>" + rows.map(row =>
      `<article class="panel"><h3>${escapeHtml(row.mahara_courses?.title || "دورة غير متاحة")}</h3><p>${joinStates[row.status]}</p>${row.mahara_courses ? button("course/"+row.course_id,"عرض الدورة","ghost") : ""}</article>`
    ).join("");
  } catch {
    if (view.isConnected) view.textContent = "تعذّر تحميل طلبات الانضمام.";
  }
}

function addMaterialInteractions(card,itemId) {
  const panel = document.createElement("details");
  panel.className = "material-reactions";
  panel.innerHTML = '<summary>التعليقات والإعجاب</summary><div class="material-thread"></div>';
  card.append(panel);
  const thread = panel.querySelector(".material-thread");

  async function load() {
    const [comments,likes,ownLike] = await Promise.all([
      cloud.rest("mahara_item_comments?item_id=eq."+itemId+"&order=created_at.desc,id.desc&limit=50"),
      cloud.rest("mahara_item_likes?select=author_id&item_id=eq."+itemId+"&limit=1000"),
      cloud.rest("mahara_item_likes?select=item_id&item_id=eq."+itemId+"&author_id=eq."+cloud.id)
    ]);
    const liked = ownLike.length > 0;
    thread.innerHTML = `<div class="actions"><button id="reaction-toggle" type="button" class="ghost" aria-pressed="${liked}">${liked?"إلغاء الإعجاب":"إعجاب"} · ${likes.length === 1000 ? "1000+" : likes.length}</button></div>
      <form class="material-comment-form"><label>اكتب تعليق<textarea name="body" maxlength="1000" required></textarea></label><button>إرسال التعليق</button></form>
      <p class="muted" role="status"></p><div class="material-comments"></div>`;
    const status = thread.querySelector('[role="status"]');
    const list = thread.querySelector(".material-comments");
    async function submit(control, operation) {
      control.disabled = true;
      status.textContent = "";
      try { await operation(); await load(); }
      catch { status.textContent = "تعذّر حفظ التفاعل. حدّث الصفحة وجرّب مرة ثانية."; }
      finally { control.disabled = false; }
    }
    const toggle = thread.querySelector("#reaction-toggle");
    toggle.removeAttribute("id");
    toggle.onclick = () => submit(toggle, () => liked
      ? cloud.rest("mahara_item_likes?item_id=eq."+itemId+"&author_id=eq."+cloud.id,{method:"DELETE"})
      : cloud.rest("mahara_item_likes",{method:"POST",body:{item_id:itemId}}));
    const form = thread.querySelector("form");
    form.onsubmit = event => {
      event.preventDefault();
      const body = new FormData(form).get("body").trim();
      if (!body) {status.textContent = "اكتب تعليقك أولاً.";return;}
      void submit(form.querySelector("button"), () =>
        cloud.rest("mahara_item_comments",{method:"POST",body:{item_id:itemId,body}}));
    };
    if (!comments.length) list.textContent = "بعد ماكو تعليقات.";
    for (const comment of comments) {
      const entry = document.createElement("article");
      entry.className = "card";
      entry.innerHTML = `<strong>${escapeHtml(comment.author_name)}</strong><p style="white-space:pre-wrap">${escapeHtml(comment.body)}</p>`;
      if (comment.author_id === cloud.id || admin) {
        const remove = document.createElement("button");
        remove.className = "ghost";
        remove.textContent = "حذف التعليق";
        remove.onclick = () => {
          if (window.confirm("تحذف هذا التعليق؟")) void submit(remove, () =>
            cloud.rest("mahara_item_comments?id=eq."+comment.id,{method:"DELETE"}));
        };
        entry.append(remove);
      }
      list.append(entry);
    }
  }

  panel.ontoggle = async () => {
    if (!panel.open) return;
    thread.textContent = "جاري تحميل التعليقات…";
    try { await load(); }
    catch { thread.textContent = "تعذّر تحميل التفاعلات. تحقق من الاتصال بخادم مهارة."; }
  };
  return panel;
}
