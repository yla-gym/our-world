(() => {
  const path = (location.pathname || '').toLowerCase();
  if (path.endsWith('/cinema.html') || path.endsWith('cinema.html')) return;

  const AUDIO_SRC = 'love_guitar_violin.mp3';
  const MUTE_KEY = 'ow_bgm_muted';

  const audio = document.createElement('audio');
  audio.id = 'ow-bgm-audio';
  audio.src = AUDIO_SRC;
  audio.loop = true;
  audio.preload = 'auto';
  document.body.appendChild(audio);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'ow-bgm-toggle';
  btn.setAttribute('aria-label', 'كتم أو تشغيل الموسيقى');
  Object.assign(btn.style, {
    position: 'fixed',
    bottom: '16px',
    left: '16px',
    zIndex: '9999',
    width: '40px',
    height: '40px',
    borderRadius: '999px',
    border: '1px solid rgba(148,163,184,.35)',
    background: 'rgba(22,28,38,.82)',
    color: '#e2e8f0',
    fontSize: '1.05rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    backdropFilter: 'blur(8px)',
    boxShadow: '0 6px 18px rgba(0,0,0,.35)'
  });

  let muted = localStorage.getItem(MUTE_KEY) === '1';

  function syncUI() {
    audio.muted = muted;
    btn.textContent = muted ? '🔇' : '🎵';
  }

  function tryPlay() {
    if (muted) return;
    audio.play().catch(() => {});
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    muted = !muted;
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    syncUI();
    if (!muted) tryPlay();
    else audio.pause();
  });

  document.body.appendChild(btn);
  syncUI();
  tryPlay();

  const unlock = () => {
    tryPlay();
    if (audio.paused === false) {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
})();
