export function createDrafts(kit) {
  const { $, accept, api, car, render, toast } = kit;
  let chatSending = false,
    chatPending = null;
  const chatKey = () => 'simulator-chat-draft:' + (kit.data?.viewer?.id || kit.data?.me?.id);
  function saveChatDraft(value) {
    if (!kit.data?.viewer?.id && !kit.data?.me) return;
    try {
      localStorage.setItem(chatKey(), value);
    } catch {}
  }
  function restoreChatDraft() {
    const input = document.querySelector('[data-form=chat] input');
    if (input && (kit.data?.viewer?.id || kit.data?.me))
      try {
        input.value = localStorage.getItem(chatKey()) || '';
      } catch {}
  }
  const drafts = new Map();
  let commandTail = Promise.resolve(),
    pendingCommands = 0;
  const formKey = f =>
    f.dataset.form +
    ':' +
    (f.dataset.form === 'session-setup' ? f.dataset.mode + ':' + f.dataset.event + ':' : '') +
    (f.dataset.slot || '');
  function rememberDraft(f) {
    if (f.dataset.form === 'chat') {
      saveChatDraft(f.elements.text.value);
      return;
    }
    if (!['identity', 'strategy', 'proposal', 'live', 'session-setup'].includes(f.dataset.form)) return;
    drafts.set(
      formKey(f),
      Array.from(f.elements)
        .filter(el => el.name)
        .map(el => ({ name: el.name, value: el.value, checked: el.checked, type: el.type }))
    );
    if (f.dataset.form === 'identity') kit.identityDirty = true;
    formNotice(
      f,
      f.dataset.form === 'proposal'
        ? 'Bozza conservata; pubblica per condividerla.'
        : 'Salvataggio automatico…'
    );
    queueAutoSave(f);
    persistAutoDrafts();
  }
  function formNotice(f, message) {
    if (!f?.isConnected) return;
    let out = f.querySelector('[data-save-status]');
    if (!out) {
      out = document.createElement('output');
      out.dataset.saveStatus = '';
      out.setAttribute('role', 'status');
      out.style.cssText = 'display:block;margin-top:10px';
      f.append(out);
    }
    out.textContent = message;
  }
  function restoreDrafts() {
    for (const f of document.querySelectorAll('[data-form]')) {
      const draft = drafts.get(formKey(f));
      if (!draft) continue;
      for (const entry of draft) {
        const el = Array.from(f.elements).find(
          el => el.name === entry.name && (entry.type !== 'checkbox' || el.value === entry.value)
        );
        if (el) {
          el.value = entry.value;
          if (entry.type === 'checkbox') el.checked = entry.checked;
        }
      }
      formNotice(f, autoJobs.has(formKey(f)) ? 'Salvataggio automatico in attesa…' : 'Bozza conservata');
      if (f.dataset.form === 'identity') {
        const fd = new FormData(f);
        $('livery').innerHTML = car({
          count: Number(fd.get('count')),
          colors: [0, 1, 2].map(i => fd.get('color' + i))
        });
      }
    }
  }
  function command(body, { quiet = false, automatic = false } = {}) {
    const key =
        body.action +
        ':' +
        (body.action === 'session-setup' ? body.mode + ':' + body.event + ':' : '') +
        (['strategy', 'live', 'session-setup'].includes(body.action) ? body.slot : ''),
      submittedDraft = drafts.get(key);
    const findForm = () => Array.from(document.querySelectorAll('[data-form]')).find(f => formKey(f) === key);
    body = JSON.parse(JSON.stringify(body));
    pendingCommands++;
    kit.busy = true;
    formNotice(findForm(), 'Salvataggio in corso…');
    const job = commandTail.then(async () => {
      try {
        accept(await api(body));
        if (drafts.get(key) === submittedDraft) drafts.delete(key);
        kit.identityDirty = drafts.has('identity:');
        persistAutoDrafts();
        if (!quiet) {
          render();
          formNotice(
            findForm(),
            drafts.has(key) ? 'Salvato. Ci sono nuove modifiche da salvare.' : 'Salvato sul server ✓'
          );
          toast(
            body.action === 'strategy' ? 'Piano pilota ' + (body.slot + 1) + ' salvato' : 'Salvato sul server'
          );
        }
        return true;
      } catch (e) {
        formNotice(findForm(), 'Non salvato: ' + e.message);
        if (!automatic) toast(e.message);
        return false;
      } finally {
        pendingCommands--;
        kit.busy = pendingCommands > 0;
      }
    });
    commandTail = job.catch(() => {});
    return job;
  }

  const autoJobs = new Map();
  let autoOwner = null,
    autoTimer = 0,
    autoRunning = false;
  const autoKey = () => 'simulator-autosave:' + kit.data?.me?.id;
  function persistAutoDrafts() {
    if (!kit.data?.me) return;
    try {
      localStorage.setItem(autoKey(), JSON.stringify({ drafts: [...drafts], jobs: [...autoJobs] }));
    } catch {}
  }
  function loadAutoDrafts() {
    if (!kit.data?.me || autoOwner === kit.data.me.id) return;
    autoOwner = kit.data.me.id;
    drafts.clear();
    autoJobs.clear();
    try {
      const saved = JSON.parse(localStorage.getItem(autoKey()) || '{}');
      for (const [k, v] of saved.drafts || []) if (Array.isArray(v)) drafts.set(k, v);
      for (const [k, v] of saved.jobs || [])
        if (
          v?.body &&
          ['identity', 'strategy', 'live', 'session-setup'].includes(v.body.action) &&
          (v.body.action !== 'live' || v.race === kit.data.race?.id) &&
          (v.body.action !== 'session-setup' || v.body.event === kit.data.sessions?.event)
        )
          autoJobs.set(k, v);
    } catch {}
    kit.identityDirty = drafts.has('identity:');
    scheduleAutoSave();
  }
  function scheduleAutoSave() {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(flushAutoSaves, 400);
  }
  function queueAutoSave(f) {
    const key = formKey(f),
      type = f.dataset.form;
    if (!['identity', 'strategy', 'live', 'session-setup'].includes(type)) return;
    if (!f.checkValidity()) {
      autoJobs.delete(key);
      formNotice(f, 'Bozza salvata: completa i valori validi');
      return;
    }
    const fd = new FormData(f),
      slot = Number(f.dataset.slot);
    let body;
    if (type === 'identity')
      body = {
        action: type,
        name: fd.get('name'),
        count: Number(fd.get('count')),
        colors: [0, 1, 2].map(i => fd.get('color' + i))
      };
    else if (type === 'session-setup')
      body = {
        action: type,
        mode: f.dataset.mode,
        event: kit.data.sessions.event,
        slot,
        setup: kit.getSessionSetup(f)
      };
    else body = { action: type, slot, strategy: kit.getStrategy(f) };
    if (type === 'live') {
      const c = kit.data.race?.cars.find(c => c.own && c.slot === slot);
      if (!c) return;
    }
    autoJobs.set(key, { body, race: kit.data.race?.id });
    scheduleAutoSave();
  }
  async function flushAutoSaves() {
    clearTimeout(autoTimer);
    if (autoRunning || !kit.token || !kit.data?.me) return;
    autoRunning = true;
    const batch = [...autoJobs];
    try {
      for (const [key, job] of batch) {
        if (autoJobs.get(key) !== job) continue;
        if (!drafts.has(key)) {
          autoJobs.delete(key);
          continue;
        }
        if (
          (job.body.action === 'live' && job.race !== kit.data.race?.id) ||
          (job.body.action === 'session-setup' && job.body.event !== kit.data.sessions?.event)
        ) {
          autoJobs.delete(key);
          drafts.delete(key);
          continue;
        }
        const ok = await command(job.body, { quiet: true, automatic: true });
        if (ok && autoJobs.get(key) === job) {
          autoJobs.delete(key);
          const f = [...document.querySelectorAll('[data-form]')].find(f => formKey(f) === key);
          formNotice(f, 'Salvato automaticamente ✓');
        }
        persistAutoDrafts();
      }
    } finally {
      autoRunning = false;
      if ([...autoJobs].some(([k, v]) => !batch.some(([bk, bv]) => k === bk && v === bv))) scheduleAutoSave();
    }
  }
  return {
    autoJobs,
    command,
    drafts,
    flushAutoSaves,
    formKey,
    formNotice,
    loadAutoDrafts,
    persistAutoDrafts,
    rememberDraft,
    restoreChatDraft,
    restoreDrafts,
    saveChatDraft,
    get chatPending() {
      return chatPending;
    },
    set chatPending(v) {
      chatPending = v;
    },
    get chatSending() {
      return chatSending;
    },
    set chatSending(v) {
      chatSending = v;
    },
    get commandTail() {
      return commandTail;
    },
    set commandTail(v) {
      commandTail = v;
    }
  };
}
