/* ==========================================================================
   TROÇKİ VİTANEX v1.8.0 — Supabase Bulut Senkronizasyon Modülü
   Bilgisayar ve telefon arasında güvenli, kullanıcıya özel (RLS) otomatik
   kayıt eşitleme. Çevrimdışı çalışmayı bozmaz.
   ========================================================================== */

(function (global) {
  "use strict";

  const SUPABASE_URL = "https://xzwsastwnujgfbxpveov.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_BMyVxp-TNaaA0usEGcKijA_lcqf2XAR";
  const SUPABASE_JS_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm";

  const TABLE = "vitanex_sync";
  const DEVICE_ID_KEY = "trocki_vitanex_device_id";
  const SYNC_META_KEY = "trocki_vitanex_sync_meta";
  const PRE_SYNC_BACKUP_KEY = "trocki_vitanex_pre_sync_backup";
  const PUSH_DEBOUNCE_MS = 1200;
  const POLL_INTERVAL_MS = 5 * 60 * 1000;
  const MAX_CONFLICT_RETRIES = 3;

  let client = null;
  let clientPromise = null;
  let currentUser = null;
  let realtimeChannel = null;
  let pushTimer = null;
  let syncInFlight = null;
  let syncQueued = false;
  let pollTimer = null;

  const statusListeners = new Set();

  let statusState = {
    phase: "signed_out", // signed_out | connecting | syncing | synced | pending | offline | error
    message: "Bulut eşitleme bağlı değil",
    error: null
  };

  function getOrCreateDeviceId() {
    try {
      const existing = localStorage.getItem(DEVICE_ID_KEY);
      if (existing) return existing;
      const generated = (global.crypto && typeof global.crypto.randomUUID === "function")
        ? global.crypto.randomUUID()
        : `vx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_ID_KEY, generated);
      return generated;
    } catch (e) {
      return `vx-mem-${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  const DEVICE_ID = getOrCreateDeviceId();

  function readMeta() {
    try {
      const raw = localStorage.getItem(SYNC_META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          rev: Number.isInteger(parsed.rev) ? parsed.rev : null,
          userId: typeof parsed.userId === "string" ? parsed.userId : null,
          email: typeof parsed.email === "string" ? parsed.email : null,
          lastSyncedAt: typeof parsed.lastSyncedAt === "string" ? parsed.lastSyncedAt : null,
          autoSync: parsed.autoSync !== false,
          dirty: Boolean(parsed.dirty)
        };
      }
    } catch (e) {}
    return {
      rev: null,
      userId: null,
      email: null,
      lastSyncedAt: null,
      autoSync: true,
      dirty: false
    };
  }

  let meta = readMeta();

  function saveMeta() {
    try {
      localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
    } catch (e) {}
  }

  function hasStoredSessionHint() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function formatTimeTR(iso) {
    if (!iso) return "Henüz eşitlenmedi";
    try {
      const d = new Date(iso);
      const today = new Date();
      const sameDay = d.getFullYear() === today.getFullYear()
        && d.getMonth() === today.getMonth()
        && d.getDate() === today.getDate();
      return sameDay
        ? d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })
        : d.toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return "—";
    }
  }

  function getStatus() {
    return {
      phase: statusState.phase,
      message: statusState.message,
      error: statusState.error,
      signedIn: Boolean(currentUser),
      email: currentUser?.email || meta.email || null,
      userId: currentUser?.id || meta.userId || null,
      rev: meta.rev,
      autoSync: meta.autoSync,
      dirty: meta.dirty,
      lastSyncedAt: meta.lastSyncedAt,
      lastSyncedLabel: formatTimeTR(meta.lastSyncedAt),
      hasPreSyncBackup: hasPreSyncBackup()
    };
  }

  function emitStatus() {
    const snap = getStatus();
    statusListeners.forEach((fn) => {
      try { fn(snap); } catch (e) {}
    });
  }

  function setStatus(phase, message, error = null) {
    statusState = { phase, message, error };
    emitStatus();
  }

  function subscribeStatus(fn) {
    statusListeners.add(fn);
    return () => statusListeners.delete(fn);
  }

  function hasPreSyncBackup() {
    try {
      return Boolean(localStorage.getItem(PRE_SYNC_BACKUP_KEY));
    } catch (e) {
      return false;
    }
  }

  function savePreSyncBackup(stateObj) {
    try {
      localStorage.setItem(PRE_SYNC_BACKUP_KEY, JSON.stringify({
        savedAt: new Date().toISOString(),
        data: stateObj
      }));
    } catch (e) {}
  }

  function restorePreSyncBackup() {
    try {
      const raw = localStorage.getItem(PRE_SYNC_BACKUP_KEY);
      if (!raw) throw new Error("Önceki yerel yedek bulunamadı.");
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.data) throw new Error("Yedek verisi geçersiz.");
      VXStore.importBackupJSON(JSON.stringify({ data: parsed.data }));
      return true;
    } catch (err) {
      throw err;
    }
  }

  function redirectUrl() {
    return `${window.location.origin}${window.location.pathname}`;
  }

  function formatAuthError(err) {
    const msg = String(err?.message || err || "").toLowerCase();
    if (msg.includes("invalid login credentials")) return "E-posta veya şifre hatalı.";
    if (msg.includes("email not confirmed")) return "Lütfen önce e-posta adresinizdeki doğrulama bağlantısına tıklayın.";
    if (msg.includes("user already registered")) return "Bu e-posta adresi zaten kayıtlı. Giriş Yap sekmesini kullanın.";
    if (msg.includes("password should be at least")) return "Şifre en az 8 karakter olmalıdır.";
    if (msg.includes("rate limit") || msg.includes("too many requests")) return "Çok fazla deneme yapıldı. Lütfen biraz bekleyin.";
    if (msg.includes("failed to fetch") || msg.includes("network")) return "İnternet bağlantısı kurulamadı.";
    return String(err?.message || "Beklenmeyen bir hata oluştu.");
  }

  async function ensureClient() {
    if (client) return client;
    if (window.location.protocol === "file:") {
      throw new Error("Bulut eşitleme yalnızca internet adresinden (HTTPS/localhost) çalışır.");
    }
    if (!navigator.onLine) {
      throw new Error("İnternet bağlantısı yok.");
    }
    if (!clientPromise) {
      clientPromise = import(SUPABASE_JS_URL)
        .then((mod) => {
          const createClient = mod.createClient || mod.default?.createClient;
          if (typeof createClient !== "function") {
            throw new Error("Supabase istemcisi yüklenemedi.");
          }
          client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
            auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true
            }
          });

          client.auth.onAuthStateChange((event, session) => {
            if (event === "PASSWORD_RECOVERY") {
              currentUser = session?.user || null;
              openPasswordRecoveryModal();
              return;
            }
            if (event === "SIGNED_OUT") {
              handleSignedOutLocal();
              return;
            }
            if ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") && session?.user) {
              const prevUid = currentUser?.id;
              currentUser = session.user;
              if (meta.userId !== currentUser.id) {
                meta = {
                  rev: null,
                  userId: currentUser.id,
                  email: currentUser.email || null,
                  lastSyncedAt: null,
                  autoSync: true,
                  dirty: false
                };
                saveMeta();
              } else if (meta.email !== currentUser.email) {
                meta.email = currentUser.email || null;
                saveMeta();
              }
              if (prevUid !== currentUser.id) {
                subscribeRealtime();
                startPollTimer();
                scheduleSync({ immediate: true, reason: "auth" });
              } else {
                emitStatus();
              }
            }
          });

          return client;
        })
        .catch((err) => {
          clientPromise = null;
          throw err;
        });
    }
    return clientPromise;
  }

  // ---------------- Çakışma / Birleştirme Motoru ----------------
  function cloneJSON(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isRealData(st) {
    return Boolean(st && st.meta && st.meta.isDemo === false);
  }

  function parseTime(iso) {
    const t = Date.parse(iso || "");
    return Number.isFinite(t) ? t : 0;
  }

  function mergeArrayById(localArr, remoteArr, preferRemote) {
    const l = Array.isArray(localArr) ? localArr : [];
    const r = Array.isArray(remoteArr) ? remoteArr : [];
    const first = preferRemote ? l : r;
    const second = preferRemote ? r : l;
    const map = new Map();
    const order = [];

    for (const item of first) {
      if (item && typeof item === "object" && item.id != null) {
        const key = String(item.id);
        if (!map.has(key)) order.push(key);
        map.set(key, item);
      }
    }
    for (const item of second) {
      if (item && typeof item === "object" && item.id != null) {
        const key = String(item.id);
        if (!map.has(key)) order.push(key);
        map.set(key, item);
      }
    }
    return order.map((k) => map.get(k));
  }

  function mergePlainMap(localMap, remoteMap, preferRemote) {
    const l = localMap && typeof localMap === "object" && !Array.isArray(localMap) ? localMap : {};
    const r = remoteMap && typeof remoteMap === "object" && !Array.isArray(remoteMap) ? remoteMap : {};
    return preferRemote ? { ...l, ...r } : { ...r, ...l };
  }

  function mergeMedLogs(localLogs, remoteLogs) {
    const l = localLogs && typeof localLogs === "object" ? localLogs : {};
    const r = remoteLogs && typeof remoteLogs === "object" ? remoteLogs : {};
    const keys = new Set([...Object.keys(l), ...Object.keys(r)]);
    const out = {};
    keys.forEach((date) => {
      const lm = l[date] && typeof l[date] === "object" ? l[date] : {};
      const rm = r[date] && typeof r[date] === "object" ? r[date] : {};
      const meds = new Set([...Object.keys(lm), ...Object.keys(rm)]);
      out[date] = {};
      meds.forEach((id) => {
        out[date][id] = Boolean(lm[id] || rm[id]);
      });
    });
    return out;
  }

  function mergeWaterMap(localWater, remoteWater, preferRemote) {
    const base = mergePlainMap(localWater, remoteWater, preferRemote);
    const l = localWater && typeof localWater === "object" ? localWater : {};
    const r = remoteWater && typeof remoteWater === "object" ? remoteWater : {};
    Object.keys(base).forEach((d) => {
      const lv = Number(l[d]);
      const rv = Number(r[d]);
      if (Number.isFinite(lv) && Number.isFinite(rv)) {
        base[d] = Math.max(lv, rv);
      }
    });
    return base;
  }

  function mergeStates(localState, remoteState) {
    const localReal = isRealData(localState);
    const remoteReal = isRealData(remoteState);
    if (!localReal && remoteReal) return cloneJSON(remoteState);
    if (localReal && !remoteReal) return cloneJSON(localState);

    const localTs = parseTime(localState?.meta?.updatedAt);
    const remoteTs = parseTime(remoteState?.meta?.updatedAt);
    const preferRemote = remoteTs >= localTs;

    const l = cloneJSON(localState || {});
    const r = cloneJSON(remoteState || {});
    const primary = preferRemote ? r : l;
    const secondary = preferRemote ? l : r;

    const merged = {
      ...secondary,
      ...primary,
      meta: {
        ...secondary.meta,
        ...primary.meta,
        version: VXStore.APP_VERSION,
        isDemo: localReal || remoteReal ? false : Boolean(primary.meta?.isDemo),
        demoBannerDismissed: Boolean(l.meta?.demoBannerDismissed || r.meta?.demoBannerDismissed),
        lastBackupAt: [l.meta?.lastBackupAt, r.meta?.lastBackupAt].filter(Boolean).sort().pop() || null,
        updatedAt: new Date().toISOString()
      },
      profile: { ...secondary.profile, ...primary.profile },
      goals: { ...secondary.goals, ...primary.goals },
      health: {
        vitals: mergeArrayById(l.health?.vitals, r.health?.vitals, preferRemote),
        water: mergeWaterMap(l.health?.water, r.health?.water, preferRemote),
        waterLogs: mergeArrayById(l.health?.waterLogs, r.health?.waterLogs, preferRemote),
        medications: mergeArrayById(l.health?.medications, r.health?.medications, preferRemote),
        medLogs: mergeMedLogs(l.health?.medLogs, r.health?.medLogs),
        appointments: mergeArrayById(l.health?.appointments, r.health?.appointments, preferRemote)
      },
      nutrition: {
        meals: mergeArrayById(l.nutrition?.meals, r.nutrition?.meals, preferRemote),
        monthlyMenu: mergePlainMap(l.nutrition?.monthlyMenu, r.nutrition?.monthlyMenu, preferRemote)
      },
      finance: {
        transactions: mergeArrayById(l.finance?.transactions, r.finance?.transactions, preferRemote),
        categoryBudgets: mergePlainMap(l.finance?.categoryBudgets, r.finance?.categoryBudgets, preferRemote),
        paymentPlans: mergeArrayById(l.finance?.paymentPlans, r.finance?.paymentPlans, preferRemote)
      },
      tasks: mergeArrayById(l.tasks, r.tasks, preferRemote),
      walking: mergeArrayById(l.walking, r.walking, preferRemote),
      education: mergeArrayById(l.education, r.education, preferRemote),
      growth: {
        habits: mergeArrayById(l.growth?.habits, r.growth?.habits, preferRemote),
        books: mergeArrayById(l.growth?.books, r.growth?.books, preferRemote),
        journals: mergeArrayById(l.growth?.journals, r.growth?.journals, preferRemote)
      },
      social: mergeArrayById(l.social, r.social, preferRemote),
      career: {
        projects: mergeArrayById(l.career?.projects, r.career?.projects, preferRemote),
        logs: mergeArrayById(l.career?.logs, r.career?.logs, preferRemote)
      },
      notifications: {
        readIds: Array.from(new Set([
          ...(Array.isArray(l.notifications?.readIds) ? l.notifications.readIds : []),
          ...(Array.isArray(r.notifications?.readIds) ? r.notifications.readIds : [])
        ])).slice(-200)
      }
    };

    return merged;
  }

  // ---------------- Veritabanı İşlemleri ----------------
  async function fetchRemoteRow(sb, userId) {
    const { data, error } = await sb
      .from(TABLE)
      .select("user_id, state, rev, device_id, updated_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  }

  async function insertRemoteRow(sb, userId, stateObj) {
    const { data, error } = await sb
      .from(TABLE)
      .insert({
        user_id: userId,
        state: stateObj,
        device_id: DEVICE_ID
      })
      .select("rev, updated_at")
      .single();
    if (error) return { data: null, error };
    return { data, error: null };
  }

  async function updateRemoteRow(sb, userId, expectedRev, stateObj) {
    const { data, error } = await sb
      .from(TABLE)
      .update({
        state: stateObj,
        device_id: DEVICE_ID
      })
      .eq("user_id", userId)
      .eq("rev", expectedRev)
      .select("rev, updated_at")
      .maybeSingle();
    if (error) return { data: null, error };
    return { data: data || null, error: null };
  }

  function applyRemoteLocally(remoteRow, { backupFirst = false } = {}) {
    if (backupFirst) {
      savePreSyncBackup(VXStore.getState());
    }
    VXStore.applyRemoteState(remoteRow.state);
    meta.rev = remoteRow.rev;
    meta.userId = currentUser.id;
    meta.email = currentUser.email || meta.email;
    meta.dirty = false;
    meta.lastSyncedAt = remoteRow.updated_at || new Date().toISOString();
    saveMeta();
  }

  async function performSync({ manual = false } = {}) {
    if (!currentUser) {
      setStatus("signed_out", "Bulut eşitleme bağlı değil");
      return getStatus();
    }
    if (!navigator.onLine) {
      setStatus("offline", meta.dirty ? "Çevrimdışı · bekleyen değişiklik var" : "Çevrimdışı");
      return getStatus();
    }

    const sb = await ensureClient();
    const userId = currentUser.id;
    setStatus("syncing", "Eşitleniyor…");

    const localState = VXStore.getState();
    const remoteRow = await fetchRemoteRow(sb, userId);

    // İlk kurulum: bulutta henüz kayıt yok → yerel veriyi yükle
    if (!remoteRow) {
      const ins = await insertRemoteRow(sb, userId, localState);
      if (ins.data) {
        meta.rev = ins.data.rev;
        meta.userId = userId;
        meta.email = currentUser.email || meta.email;
        meta.dirty = false;
        meta.lastSyncedAt = ins.data.updated_at || new Date().toISOString();
        saveMeta();
        setStatus("synced", `Eşitlendi · ${formatTimeTR(meta.lastSyncedAt)}`);
        if (manual) VXUI.toast("Veriler buluta yüklendi.", "success");
        return getStatus();
      }
      if (ins.error && ins.error.code === "23505") {
        // Diğer cihaz aynı anda oluşturdu → yeniden çek ve birleştir
        return performSyncWithRetry(sb, userId, 1, manual);
      }
      throw ins.error || new Error("Bulut kaydı oluşturulamadı.");
    }

    const sameAccountSyncedBefore = meta.userId === userId && Number.isInteger(meta.rev);

    // Daha önce senkronize edilmemiş yeni cihaz bağlantısı
    if (!sameAccountSyncedBefore) {
      const localReal = isRealData(localState);
      const remoteReal = isRealData(remoteRow.state);
      if (!localReal && remoteReal) {
        // Taze cihaz (örnek veri) + bulutta gerçek veri → bulutu uygula
        applyRemoteLocally(remoteRow, { backupFirst: true });
        setStatus("synced", `Eşitlendi · ${formatTimeTR(meta.lastSyncedAt)}`);
        if (manual) VXUI.toast("Buluttaki kayıtlar bu cihaza indirildi.", "success");
        return getStatus();
      }
      if (localReal && !remoteReal) {
        // Bu cihazda gerçek veri, bulutta örnek veri → yereli buluta yaz
        return pushWithConflictMerge(sb, userId, remoteRow, localState, manual, 0);
      }
      // Her iki tarafta da veri var → güvenli birleştirme + güvenlik yedeği
      savePreSyncBackup(localState);
      const merged = mergeStates(localState, remoteRow.state);
      return pushWithConflictMerge(sb, userId, remoteRow, merged, manual, 0, true);
    }

    // Normal durum: uzak rev daha yeni ve yerelde değişiklik yok → doğrudan indir
    if (remoteRow.rev > meta.rev && !meta.dirty) {
      applyRemoteLocally(remoteRow);
      setStatus("synced", `Eşitlendi · ${formatTimeTR(meta.lastSyncedAt)}`);
      if (manual) VXUI.toast("Diğer cihazdaki güncellemeler alındı.", "success");
      return getStatus();
    }

    // Normal durum: uzak rev aynı ve yerelde değişiklik var → doğrudan gönder
    if (remoteRow.rev === meta.rev && meta.dirty) {
      const upd = await updateRemoteRow(sb, userId, remoteRow.rev, localState);
      if (upd.data) {
        meta.rev = upd.data.rev;
        meta.dirty = false;
        meta.lastSyncedAt = upd.data.updated_at || new Date().toISOString();
        saveMeta();
        setStatus("synced", `Eşitlendi · ${formatTimeTR(meta.lastSyncedAt)}`);
        if (manual) VXUI.toast("Değişiklikler buluta gönderildi.", "success");
        return getStatus();
      }
      if (upd.error) throw upd.error;
      // Çakışma (rev tam gönderirken değişti)
      return performSyncWithRetry(sb, userId, 1, manual);
    }

    // Çakışma: hem uzak rev ilerlemiş hem yerelde bekleyen değişiklik var → birleştir ve gönder
    if (remoteRow.rev > meta.rev && meta.dirty) {
      savePreSyncBackup(localState);
      const merged = mergeStates(localState, remoteRow.state);
      return pushWithConflictMerge(sb, userId, remoteRow, merged, manual, 0, true);
    }

    // Her şey güncel
    meta.rev = remoteRow.rev;
    meta.lastSyncedAt = meta.lastSyncedAt || remoteRow.updated_at || new Date().toISOString();
    meta.dirty = false;
    saveMeta();
    setStatus("synced", `Eşitlendi · ${formatTimeTR(meta.lastSyncedAt)}`);
    if (manual) VXUI.toast("Bilgisayar ve telefon zaten eşit.", "success");
    return getStatus();
  }

  async function performSyncWithRetry(sb, userId, attempt, manual) {
    if (attempt > MAX_CONFLICT_RETRIES) {
      throw new Error("Eşzamanlı düzenleme çakışması çözülemedi. Lütfen tekrar deneyin.");
    }
    const remoteRow = await fetchRemoteRow(sb, userId);
    if (!remoteRow) return performSync({ manual });
    const localState = VXStore.getState();
    savePreSyncBackup(localState);
    const merged = mergeStates(localState, remoteRow.state);
    return pushWithConflictMerge(sb, userId, remoteRow, merged, manual, attempt, true);
  }

  async function pushWithConflictMerge(sb, userId, remoteRow, stateToPush, manual, attempt, applyLocally = false) {
    const upd = await updateRemoteRow(sb, userId, remoteRow.rev, stateToPush);
    if (upd.error) throw upd.error;
    if (!upd.data) {
      return performSyncWithRetry(sb, userId, attempt + 1, manual);
    }
    if (applyLocally) {
      VXStore.applyRemoteState(stateToPush);
    }
    meta.rev = upd.data.rev;
    meta.userId = userId;
    meta.email = currentUser.email || meta.email;
    meta.dirty = false;
    meta.lastSyncedAt = upd.data.updated_at || new Date().toISOString();
    saveMeta();
    setStatus("synced", `Eşitlendi · ${formatTimeTR(meta.lastSyncedAt)}`);
    if (manual) VXUI.toast("Kayıtlar güvenle birleştirildi ve eşitlendi.", "success");
    return getStatus();
  }

  function syncNow({ manual = false } = {}) {
    if (!currentUser) {
      if (manual) openSyncModal();
      return Promise.resolve(getStatus());
    }
    if (syncInFlight) {
      syncQueued = true;
      return syncInFlight;
    }
    syncInFlight = performSync({ manual })
      .catch((err) => {
        const msg = formatAuthError(err);
        setStatus("error", "Eşitleme hatası", msg);
        if (manual) VXUI.toast(msg, "danger", 4200);
        return getStatus();
      })
      .finally(() => {
        syncInFlight = null;
        if (syncQueued) {
          syncQueued = false;
          if (currentUser && navigator.onLine) {
            scheduleSync({ immediate: false });
          }
        }
      });
    return syncInFlight;
  }

  function scheduleSync({ immediate = false } = {}) {
    if (!currentUser || !meta.autoSync) return;
    if (!navigator.onLine) {
      setStatus("offline", meta.dirty ? "Çevrimdışı · bekleyen değişiklik var" : "Çevrimdışı");
      return;
    }
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
    }
    if (immediate) {
      syncNow({ manual: false });
      return;
    }
    pushTimer = setTimeout(() => {
      pushTimer = null;
      syncNow({ manual: false });
    }, PUSH_DEBOUNCE_MS);
  }

  function onLocalStoreChange() {
    if (!currentUser) return;
    meta.dirty = true;
    saveMeta();
    if (!navigator.onLine) {
      setStatus("offline", "Çevrimdışı · bekleyen değişiklik var");
      return;
    }
    if (!meta.autoSync) {
      setStatus("pending", "Bekleyen yerel değişiklik var");
      return;
    }
    setStatus("pending", "Değişiklikler gönderiliyor…");
    scheduleSync({ immediate: false });
  }

  // ---------------- Realtime & Zamanlayıcı ----------------
  function unsubscribeRealtime() {
    if (realtimeChannel && client) {
      try { client.removeChannel(realtimeChannel); } catch (e) {}
    }
    realtimeChannel = null;
  }

  function subscribeRealtime() {
    unsubscribeRealtime();
    if (!client || !currentUser) return;
    const uid = currentUser.id;
    realtimeChannel = client
      .channel(`vitanex-sync-${uid}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: TABLE,
          filter: `user_id=eq.${uid}`
        },
        (payload) => {
          const rec = payload.new;
          if (!rec) return;
          if (rec.device_id === DEVICE_ID) return;
          if (meta.rev != null && rec.rev <= meta.rev) return;
          if (!meta.autoSync && meta.dirty) {
            setStatus("pending", "Bulutta yeni kayıt var");
            return;
          }
          scheduleSync({ immediate: true });
        }
      )
      .subscribe();
  }

  function stopPollTimer() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPollTimer() {
    stopPollTimer();
    pollTimer = setInterval(() => {
      if (currentUser && meta.autoSync && document.visibilityState === "visible" && navigator.onLine) {
        syncNow({ manual: false });
      }
    }, POLL_INTERVAL_MS);
  }

  function handleSignedOutLocal() {
    unsubscribeRealtime();
    stopPollTimer();
    if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
    currentUser = null;
    meta = {
      rev: null,
      userId: null,
      email: null,
      lastSyncedAt: null,
      autoSync: true,
      dirty: false
    };
    saveMeta();
    setStatus("signed_out", "Bulut eşitleme bağlı değil");
  }

  // ---------------- Auth İşlemleri ----------------
  async function signIn(email, password) {
    const cleanEmail = String(email || "").trim();
    if (!cleanEmail || !password) throw new Error("E-posta ve şifre girin.");
    setStatus("connecting", "Giriş yapılıyor…");
    try {
      const sb = await ensureClient();
      const { data, error } = await sb.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) throw error;
      currentUser = data.user;
      meta.userId = currentUser.id;
      meta.email = currentUser.email || cleanEmail;
      saveMeta();
      subscribeRealtime();
      startPollTimer();
      await syncNow({ manual: true });
      return { user: currentUser };
    } catch (err) {
      const msg = formatAuthError(err);
      setStatus("error", "Giriş başarısız", msg);
      throw new Error(msg);
    }
  }

  async function signUp(email, password) {
    const cleanEmail = String(email || "").trim();
    if (!cleanEmail) throw new Error("Geçerli bir e-posta adresi girin.");
    if (!password || String(password).length < 8) throw new Error("Şifre en az 8 karakter olmalıdır.");
    setStatus("connecting", "Hesap oluşturuluyor…");
    try {
      const sb = await ensureClient();
      const { data, error } = await sb.auth.signUp({
        email: cleanEmail,
        password,
        options: { emailRedirectTo: redirectUrl() }
      });
      if (error) throw error;
      if (data.session && data.user) {
        currentUser = data.user;
        meta.userId = currentUser.id;
        meta.email = currentUser.email || cleanEmail;
        saveMeta();
        subscribeRealtime();
        startPollTimer();
        await syncNow({ manual: true });
        return { user: currentUser, needsEmailConfirm: false };
      }
      setStatus("signed_out", "E-posta doğrulaması bekleniyor");
      return { user: data.user, needsEmailConfirm: true };
    } catch (err) {
      const msg = formatAuthError(err);
      setStatus("signed_out", "Bulut eşitleme bağlı değil", msg);
      throw new Error(msg);
    }
  }

  async function resetPassword(email) {
    const cleanEmail = String(email || "").trim();
    if (!cleanEmail) throw new Error("E-posta adresinizi girin.");
    const sb = await ensureClient();
    const { error } = await sb.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: redirectUrl()
    });
    if (error) throw new Error(formatAuthError(error));
    return true;
  }

  async function signOut() {
    try {
      if (client) await client.auth.signOut();
    } catch (e) {}
    handleSignedOutLocal();
    VXUI.toast("Bulut oturumu kapatıldı. Yerel kayıtlarınız korundu.");
  }

  function setAutoSync(enabled) {
    meta.autoSync = Boolean(enabled);
    saveMeta();
    if (currentUser && meta.autoSync) {
      syncNow({ manual: false });
    } else {
      emitStatus();
    }
  }

  // ---------------- Modal & Ayar Kartı Arayüzü ----------------
  function openPasswordRecoveryModal() {
    VXUI.openModal({
      title: "Yeni Şifre Belirle",
      subtitle: "Bulut eşitleme hesabınız için yeni şifre girin",
      html: `
        <form id="vx-recovery-form" class="stack-sm">
          <div class="form-field">
            <label class="form-label" for="vx-rec-pass">Yeni Şifre (en az 8 karakter)</label>
            <input class="input" id="vx-rec-pass" type="password" minlength="8" autocomplete="new-password" required>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-modal-cancel>Vazgeç</button>
            <button type="submit" class="btn btn-primary">Şifreyi Güncelle</button>
          </div>
        </form>
      `,
      onMount: (body) => {
        body.querySelector("[data-modal-cancel]")?.addEventListener("click", VXUI.closeModal);
        body.querySelector("#vx-recovery-form")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const pass = body.querySelector("#vx-rec-pass").value;
          try {
            const sb = await ensureClient();
            const { error } = await sb.auth.updateUser({ password: pass });
            if (error) throw error;
            VXUI.closeModal();
            VXUI.toast("Şifreniz güncellendi.", "success");
          } catch (err) {
            VXUI.toast(formatAuthError(err), "danger");
          }
        });
      }
    });
  }

  function renderPanelHTML(idPrefix = "sync") {
    const st = getStatus();
    const esc = VXUI.esc;
    const I = VXIcons;

    if (st.signedIn) {
      const badgeClass = st.phase === "synced"
        ? "badge-success"
        : st.phase === "error"
          ? "badge-danger"
          : (st.phase === "offline" || st.phase === "pending")
            ? "badge-warning"
            : "badge-info";
      const badgeText = st.phase === "synced"
        ? "Eşitlendi"
        : st.phase === "syncing"
          ? "Eşitleniyor"
          : st.phase === "offline"
            ? "Çevrimdışı"
            : st.phase === "pending"
              ? "Bekliyor"
              : st.phase === "error"
                ? "Hata"
                : "Bağlı";
      return `
        <div class="stack-sm">
          <div class="sync-account-box">
            <div class="sync-account-info">
              <strong>${esc(st.email || "Bağlı hesap")}</strong>
              <span class="muted" style="font-size:12px">${esc(st.message)}</span>
            </div>
            <span class="badge ${badgeClass}">${badgeText}</span>
          </div>
          ${st.error ? `<div class="callout" style="color:var(--danger)">${I.svg("alert")}<span>${esc(st.error)}</span></div>` : ""}
          <div class="settings-row">
            <div class="settings-row-info">
              <strong>Otomatik Eşitleme</strong>
              <span>Her değişiklikte bilgisayar ve telefonu anında eşitle</span>
            </div>
            <label class="switch"><input type="checkbox" id="${idPrefix}-auto-toggle" ${st.autoSync ? "checked" : ""}><span class="switch-slider"></span></label>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-primary btn-sm" id="${idPrefix}-now-btn">${I.svg("refresh")} Şimdi Eşitle</button>
            <button type="button" class="btn btn-secondary btn-sm" id="${idPrefix}-signout-btn">${I.svg("logOut")} Çıkış Yap</button>
          </div>
          ${st.hasPreSyncBackup ? `
            <div class="row-wrap">
              <button type="button" class="btn btn-ghost btn-xs" id="${idPrefix}-restore-pre">İlk eşitleme öncesi yerel yedeği geri yükle</button>
            </div>
          ` : ""}
          <p class="muted" style="font-size:11.5px">Son eşitleme: ${esc(st.lastSyncedLabel)} · Rev #${st.rev ?? "—"}</p>
        </div>
      `;
    }

    return `
      <div class="stack-sm">
        <p class="muted" style="font-size:12.5px">Bilgisayar ve telefonda <strong>aynı e-posta ve şifre</strong> ile giriş yaptığınızda tüm kayıtlar otomatik olarak eşitlenir.</p>
        <div class="sync-tabs" role="tablist">
          <button type="button" class="sync-tab active" data-sync-mode="login">Giriş Yap</button>
          <button type="button" class="sync-tab" data-sync-mode="register">Hesap Oluştur</button>
        </div>
        <form id="${idPrefix}-auth-form" class="stack-sm" data-mode="login">
          <div class="form-field">
            <label class="form-label" for="${idPrefix}-email">E-posta</label>
            <input class="input" id="${idPrefix}-email" name="email" type="email" autocomplete="email" placeholder="ornek@eposta.com" required>
          </div>
          <div class="form-field">
            <label class="form-label" for="${idPrefix}-password">Şifre</label>
            <input class="input" id="${idPrefix}-password" name="password" type="password" minlength="8" autocomplete="current-password" placeholder="En az 8 karakter" required>
          </div>
          <div class="sync-feedback hidden" id="${idPrefix}-feedback" role="status"></div>
          <div class="row-wrap">
            <button type="submit" class="btn btn-primary btn-sm" id="${idPrefix}-submit-btn">Giriş Yap ve Eşitle</button>
            <button type="button" class="btn btn-ghost btn-xs" id="${idPrefix}-reset-btn">Şifremi unuttum</button>
          </div>
        </form>
        <div class="callout">${I.svg("shield")}<span>Veriler Supabase üzerinde yalnızca sizin hesabınızın erişebileceği (RLS korumalı) alanda saklanır.</span></div>
      </div>
    `;
  }

  function bindPanel(container, idPrefix = "sync", onAfterChange = null) {
    if (!container) return;

    const rerender = () => {
      container.innerHTML = renderPanelHTML(idPrefix);
      bindPanel(container, idPrefix, onAfterChange);
      if (typeof onAfterChange === "function") onAfterChange();
    };

    const autoToggle = container.querySelector(`#${idPrefix}-auto-toggle`);
    autoToggle?.addEventListener("change", (e) => {
      setAutoSync(e.target.checked);
    });

    container.querySelector(`#${idPrefix}-now-btn`)?.addEventListener("click", async () => {
      await syncNow({ manual: true });
      rerender();
    });

    container.querySelector(`#${idPrefix}-signout-btn`)?.addEventListener("click", async () => {
      await signOut();
      rerender();
    });

    container.querySelector(`#${idPrefix}-restore-pre`)?.addEventListener("click", () => {
      VXUI.confirmDialog({
        title: "Yerel yedeği geri yükle",
        message: "İlk bulut eşitlemesinden önce bu cihazda alınan güvenlik yedeği geri yüklenecek. Devam edilsin mi?",
        confirmLabel: "Geri Yükle",
        danger: false,
        onConfirm: () => {
          try {
            restorePreSyncBackup();
            VXUI.toast("Önceki yerel yedek geri yüklendi.", "success");
          } catch (err) {
            VXUI.toast(err.message || "Geri yüklenemedi.", "danger");
          }
        }
      });
    });

    const form = container.querySelector(`#${idPrefix}-auth-form`);
    const submitBtn = container.querySelector(`#${idPrefix}-submit-btn`);
    const passInput = container.querySelector(`#${idPrefix}-password`);
    const feedback = container.querySelector(`#${idPrefix}-feedback`);

    const showFeedback = (text, kind = "info") => {
      if (!feedback) return;
      feedback.textContent = text;
      feedback.className = `sync-feedback is-${kind}`;
      feedback.classList.remove("hidden");
    };

    container.querySelectorAll("[data-sync-mode]").forEach((tab) => {
      tab.addEventListener("click", () => {
        const mode = tab.getAttribute("data-sync-mode");
        container.querySelectorAll("[data-sync-mode]").forEach((t) => t.classList.toggle("active", t === tab));
        if (form) form.setAttribute("data-mode", mode);
        if (submitBtn) submitBtn.textContent = mode === "register" ? "Hesap Oluştur" : "Giriş Yap ve Eşitle";
        if (passInput) passInput.setAttribute("autocomplete", mode === "register" ? "new-password" : "current-password");
        if (feedback) feedback.classList.add("hidden");
      });
    });

    container.querySelector(`#${idPrefix}-reset-btn`)?.addEventListener("click", async () => {
      const email = container.querySelector(`#${idPrefix}-email`)?.value?.trim();
      if (!email) {
        showFeedback("Önce e-posta adresinizi girin.", "error");
        return;
      }
      try {
        await resetPassword(email);
        showFeedback("Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.", "success");
      } catch (err) {
        showFeedback(err.message, "error");
      }
    });

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const mode = form.getAttribute("data-mode") || "login";
      const email = container.querySelector(`#${idPrefix}-email`).value.trim();
      const password = passInput.value;
      if (submitBtn) submitBtn.disabled = true;
      try {
        if (mode === "register") {
          const res = await signUp(email, password);
          if (res.needsEmailConfirm) {
            showFeedback("Doğrulama e-postası gönderildi. E-postanızı doğrulayıp Giriş Yap sekmesinden giriş yapın.", "success");
          } else {
            VXUI.toast("Hesap oluşturuldu ve bulut eşitleme başlatıldı!", "success");
            rerender();
          }
        } else {
          await signIn(email, password);
          VXUI.toast("Bulut eşitleme bağlandı!", "success");
          rerender();
        }
      } catch (err) {
        showFeedback(err.message, "error");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  function openSyncModal() {
    VXUI.openModal({
      title: "Bulut Eşitleme",
      subtitle: "Bilgisayar ↔ telefon otomatik kayıt senkronizasyonu",
      html: `<div id="sync-modal-panel">${renderPanelHTML("syncm")}</div>`,
      onMount: (body) => {
        const panel = body.querySelector("#sync-modal-panel");
        bindPanel(panel, "syncm");
      }
    });
  }

  // ---------------- Başlatma ----------------
  async function init() {
    VXStore.subscribeLocalChange(onLocalStoreChange);

    window.addEventListener("online", () => {
      if (currentUser) {
        syncNow({ manual: false });
      } else if (hasStoredSessionHint()) {
        bootSession();
      }
    });

    window.addEventListener("offline", () => {
      if (currentUser) {
        setStatus("offline", meta.dirty ? "Çevrimdışı · bekleyen değişiklik var" : "Çevrimdışı");
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && currentUser && meta.autoSync && navigator.onLine) {
        syncNow({ manual: false });
      }
    });

    window.addEventListener("focus", () => {
      if (currentUser && meta.autoSync && navigator.onLine) {
        syncNow({ manual: false });
      }
    });

    window.addEventListener("pageshow", (e) => {
      if (e.persisted && currentUser && meta.autoSync && navigator.onLine) {
        syncNow({ manual: false });
      }
    });

    const isAuthRedirect = /[?#].*(access_token|refresh_token|type=recovery|code=)/.test(window.location.href);
    if (hasStoredSessionHint() || isAuthRedirect) {
      await bootSession();
    } else {
      setStatus("signed_out", "Bulut eşitleme bağlı değil");
    }
  }

  async function bootSession() {
    if (!navigator.onLine) {
      if (meta.email) {
        setStatus("offline", meta.dirty ? "Çevrimdışı · bekleyen değişiklik var" : "Çevrimdışı");
      }
      return;
    }
    try {
      const sb = await ensureClient();
      const { data, error } = await sb.auth.getSession();
      if (error) throw error;
      if (data?.session?.user) {
        currentUser = data.session.user;
        meta.userId = currentUser.id;
        meta.email = currentUser.email || meta.email;
        saveMeta();
        subscribeRealtime();
        startPollTimer();
        await syncNow({ manual: false });
      } else {
        setStatus("signed_out", "Bulut eşitleme bağlı değil");
      }
    } catch (err) {
      if (meta.email) {
        setStatus("offline", "Bağlantı bekleniyor", formatAuthError(err));
      } else {
        setStatus("signed_out", "Bulut eşitleme bağlı değil");
      }
    }
  }

  global.VXSync = {
    init,
    getStatus,
    subscribeStatus,
    syncNow,
    signIn,
    signUp,
    resetPassword,
    signOut,
    setAutoSync,
    restorePreSyncBackup,
    renderPanelHTML,
    bindPanel,
    openSyncModal
  };
})(window);
