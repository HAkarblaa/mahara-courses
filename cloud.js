"use strict";
const cloud = (() => {
  const project = "https://tetbqsbltvoopvzdkvfd.supabase.co";
  const key = "sb_publishable_uoliors99MDmGh9l5XkNJg_bhNZyvoC";
  const storageKey = "mahara-cloud-session";
  let session;
  let refreshing;
  function storeSession(value) {
    session = value;
    if (value) localStorage.setItem(storageKey, JSON.stringify(value));
    else localStorage.removeItem(storageKey);
  }
  async function request(path, {method = "GET", body, token, prefer} = {}) {
    const signal = AbortSignal.timeout(body instanceof Blob ? 180000 : 12000);
    const headers = {apikey:key, "Content-Type":"application/json"};
    if (token) headers.Authorization = "Bearer " + token;
    if (prefer) headers.Prefer = prefer;
    if (body instanceof Blob) headers["Content-Type"] = body.type || "application/octet-stream";
    const response = await fetch(project + path, {method, headers, signal, body:body instanceof Blob ? body : JSON.stringify(body)});
    const data = await response.text();
    const decoded = data ? JSON.parse(data) : null;
    if (!response.ok) throw Object.assign(new Error(decoded?.msg || decoded?.message || decoded?.error_description || "تعذّر إكمال الطلب."),{status:response.status,code:decoded?.error_code || decoded?.code});
    return decoded;
  }
  async function access() {
    if (!session) throw new Error("سجّل الدخول أولاً.");
    if (session.expires_at > Date.now()/1000+30) return session.access_token;
    refreshing ||= request("/auth/v1/token?grant_type=refresh_token",{
      method:"POST",body:{refresh_token:session.refresh_token}
    }).then(value => {storeSession(value);return value.access_token;}).finally(() => {refreshing = null;});
    return refreshing;
  }
  return {
    async restore() {
      session = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (!session) return false;
      try { await access(); return true; }
      catch (error) { if ([400,401,403].includes(error.status)) {storeSession(null);return false;} throw error; }
    },
    async login(email,password) {
      storeSession(await request("/auth/v1/token?grant_type=password",{method:"POST",body:{email,password}}));
    },
    signup(email,password,data) {
      return request("/auth/v1/signup",{method:"POST",body:{email,password,data}});
    },
    async changePassword(current,password) {
      const user = session?.user;
      if (!user?.email) throw new Error("سجّل الدخول أولاً.");
      const fresh = await request("/auth/v1/token?grant_type=password", {
        method:"POST",body:{email:user.email,password:current}
      });
      if (fresh.user?.id !== user.id || session?.user?.id !== user.id) {
        throw new Error("تغيّرت جلسة تسجيل الدخول. جرّب مرة ثانية.");
      }
      const updated = await request("/auth/v1/user", {
        method:"PUT",token:fresh.access_token,body:{password}
      });
      if (session?.user?.id === user.id) storeSession({...fresh,user:updated});
    },
    async logout() {
      try { await request("/auth/v1/logout",{method:"POST",token:await access()}); }
      finally {storeSession(null);}
    },
    publicRest(path) {
      return request("/rest/v1/"+path);
    },
    async uploadMaterial(path,file) {
      return request("/storage/v1/object/mahara-course-materials/"+path,{method:"POST",body:file,token:await access()});
    },
    async deleteMaterial(path) {
      return request("/storage/v1/object/mahara-course-materials/"+path,{method:"DELETE",token:await access()});
    },
    async signMaterial(path) {
      const result = await request("/storage/v1/object/sign/mahara-course-materials/"+path,{
        method:"POST",body:{expiresIn:900},token:await access()
      });
      return project+"/storage/v1"+result.signedURL;
    },
    get id() {return session?.user?.id;},
    async rest(path,options = {}) {
      return request("/rest/v1/"+path,{...options,token:await access()});
    }
  };
})();
