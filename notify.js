(() => {
  if (window.__owNotifyLoaded) return;
  window.__owNotifyLoaded = true;

  const SB_URL = 'https://vipdiusdtyqgedzrbidu.supabase.co';
  const SB_KEY = 'sb_publishable_WTHGEVPeFGA0YyCFHF6o6g_ymZYXaZ9';
  const UNREAD_KEY = 'ow_chat_unread';

  if (!window.supabase) return;

  const sb = window.supabase.createClient(SB_URL, SB_KEY);
  const onChatPage = /(?:^|\/)chat\.html$/i.test(location.pathname || '');
  const onCallPage = /(?:^|\/)call\.html$/i.test(location.pathname || '');

  function readUnread() {
    try {
      const n = parseInt(localStorage.getItem(UNREAD_KEY) || '0', 10);
      return Number.isFinite(n) && n > 0 ? n : 0;
    } catch (_) {
      return 0;
    }
  }

  function writeUnread(count) {
    const safe = Math.max(0, count);
    try {
      localStorage.setItem(UNREAD_KEY, String(safe));
    } catch (_) {}
    setChatBadge(safe);
  }

  function previewText(m) {
    if (!m || m.deleted) return 'رسالة جديدة';
    if (m.kind === 'text') return (m.body || '').slice(0, 90);
    return ({ image: '📷 صورة', video: '🎬 فيديو', audio: '🎙️ رسالة صوتية' })[m.kind] || 'رسالة جديدة';
  }

  function setChatBadge(count) {
    const link = document.querySelector('a[href="chat.html"]');
    if (!link) return;
    let badge = link.querySelector('.ow-chat-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'ow-chat-badge';
      badge.style.cssText =
        'margin-inline-start:6px;padding:2px 8px;border-radius:999px;background:#ef4444;color:#fff;font-size:.78rem;font-weight:700;line-height:1.2';
      link.appendChild(badge);
    }
    if (count > 0) {
      badge.textContent = count > 9 ? '9+' : String(count);
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  }

  function playSoftPing() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.19);
      setTimeout(() => ctx.close().catch(() => {}), 300);
    } catch (_) {}
  }

  function showTopBanner(senderName, text, href = 'chat.html', iconText = '💬', persist = false) {
    const old = document.getElementById('ow-msg-banner');
    if (old) old.remove();

    const bar = document.createElement('a');
    bar.id = 'ow-msg-banner';
    bar.href = href;
    bar.style.cssText = [
      'position:fixed',
      'z-index:99999',
      'left:12px',
      'right:12px',
      'top:calc(10px + env(safe-area-inset-top))',
      'display:flex',
      'align-items:center',
      'gap:10px',
      'padding:12px 14px',
      'border-radius:16px',
      'background:rgba(22,28,38,.96)',
      'border:1px solid rgba(96,165,250,.7)',
      'color:#e2e8f0',
      'text-decoration:none',
      'box-shadow:0 12px 32px rgba(0,0,0,.55)',
      'backdrop-filter:blur(10px)',
      'font-family:"Tajawal",system-ui,sans-serif'
    ].join(';');

    const icon = document.createElement('span');
    icon.textContent = iconText;
    icon.style.fontSize = '1.35rem';

    const box = document.createElement('div');
    box.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px';

    const title = document.createElement('strong');
    title.textContent = senderName || 'رسالة جديدة';
    title.style.cssText = 'font-size:.92rem;color:#93c5fd';

    const body = document.createElement('span');
    body.textContent = text;
    body.style.cssText = 'font-size:.92rem;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';

    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '✕';
    close.setAttribute('aria-label', 'إغلاق');
    close.style.cssText = 'background:none;border:0;color:#94a3b8;font-size:1.1rem;padding:4px 6px;cursor:pointer';
    close.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      bar.remove();
    });

    box.append(title, body);
    bar.append(icon, box, close);
    document.body.appendChild(bar);

    clearTimeout(window.__owBannerTimer);
    if (!persist) {
      window.__owBannerTimer = setTimeout(() => bar.remove(), 6000);
    }
  }

  if (onChatPage) {
    writeUnread(0);
  } else {
    setChatBadge(readUnread());
  }

  window.addEventListener('storage', (e) => {
    if (e.key === UNREAD_KEY) setChatBadge(readUnread());
  });

  (async () => {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    const me = session.user.id;

    const { data: ps } = await sb.from('profiles').select('id,display_name');
    const names = new Map((ps || []).map(p => [p.id, p.display_name]));

    async function syncUnreadFromDb() {
      if (onChatPage && !document.hidden) {
        writeUnread(0);
        return;
      }
      const { count, error } = await sb
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .neq('sender', me)
        .is('read_at', null);

      if (!error && typeof count === 'number') {
        writeUnread(count);
      }
    }

    await syncUnreadFromDb();

    window.addEventListener('ow-unread-sync', () => setChatBadge(readUnread()));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncUnreadFromDb();
    });

    sb.channel('ow-global-msg-notify')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        const m = payload.new;
        if (!m || m.sender === me) return;

        if (payload.eventType === 'UPDATE' && m.read_at) {
          syncUnreadFromDb();
          return;
        }

        if (payload.eventType !== 'INSERT') return;
        if (onChatPage && !document.hidden) {
          writeUnread(0);
          return;
        }

        writeUnread(readUnread() + 1);
        playSoftPing();
        showTopBanner(names.get(m.sender) || 'حبيبي', previewText(m), 'chat.html', '💬', false);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'calls' }, (payload) => {
        const call = payload.new;
        if (!call || call.status !== 'ringing') return;

        const isCaller = call.caller_id === me;
        const isCallee = call.callee_id === me;
        if (!isCaller && !isCallee) return;
        if (onCallPage) return;

        const callerName = names.get(call.caller_id) || (isCaller ? 'نبيل' : 'نورا');
        const bannerText = isCaller ? `${callerName} يتصل بك` : `${callerName} تتصل بك`;

        playSoftPing();
        showTopBanner(
          'مكالمة جارية',
          bannerText,
          `call.html?id=${encodeURIComponent(call.id)}`,
          '📞',
          true
        );
      })
      .subscribe();
  })();
})();
