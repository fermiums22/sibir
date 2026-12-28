(() => {
  const panel = document.querySelector('.songs');
  const audio = panel.querySelector('audio');
  const toggle = panel.querySelector('.toggle');
  const status = panel.querySelector('small');
  const seek = panel.querySelector('input');
  let ready = false;
  let requested = false;
  let attempt = 0;
  const time = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  function progress() {
    seek.value = audio.currentTime;
    seek.setAttribute('aria-valuetext', time(audio.currentTime) + ' из ' + time(seek.max));
    status.textContent = time(audio.currentTime) + ' / ' + time(seek.max);
  }
  function state(playing) {
    panel.classList.toggle('playing', playing);
    toggle.setAttribute('aria-label', playing ? 'Пауза' : 'Слушать');
    toggle.title = toggle.getAttribute('aria-label');
  }
  async function play() {
    if (!ready) {
      requested = true;
      status.textContent = 'Загрузка страницы…';
      return;
    }
    const token = ++attempt;
    if (!audio.getAttribute('src') || audio.error) audio.src = 'music/za-chto-my-voevali.mp3';
    try {
      await audio.play();
    } catch (e) {
      if (token !== attempt || e.name === 'AbortError') return;
      state(false);
      status.textContent = e.name === 'NotAllowedError' ? 'Нажмите ▶, чтобы слушать' : 'Ошибка загрузки · повторить ▶';
    }
  }
  seek.disabled = true;
  audio.volume = 0.45;
  audio.addEventListener('loadedmetadata', () => {
    seek.disabled = false;
    progress();
  });
  audio.addEventListener('timeupdate', progress);
  audio.addEventListener('playing', () => { state(true); progress(); });
  audio.addEventListener('pause', () => state(false));
  seek.addEventListener('input', () => { audio.currentTime = Number(seek.value); });
  toggle.addEventListener('click', () => {
    if (audio.paused) play();
    else { ++attempt; audio.pause(); }
  });
  window.addEventListener('load', () => {
    if (location.search || location.hash) {
      ready = true;
      if (requested) play();
      return;
    }
    ready = true;
    play();
  }, {once:true});
})();
