export function createChime(saved, write, supportsBlobs) {
  let sound = saved,
    player,
    timer,
    remaining = 0;
  let lastMinute = Math.floor(Date.now() / 60000);
  const panel = document.createElement("div");
  panel.id = "chimes";
  panel.innerHTML = `<div class="chimeHeading"><h3>Quarter-hour chime</h3>
  <label><input type="checkbox">Enabled</label></div>
  <div class="chimeTimes"><span>:00 × 4</span><span>:15 × 1</span><span>:30 × 2</span><span>:45 × 3</span></div>
  <small role="status"></small>
  <div class="chimeActions"><label class="box"><span>Choose audio</span><input type="file" accept="audio/*"></label><button class="box">Test</button><button>Remove</button></div>
  <p>Keep Orbit open and allow audio. One clip plays across all schedules.</p>`;
  const [enabled, file] = panel.querySelectorAll("input");
  const [test, remove] = panel.querySelectorAll("button");
  const status = panel.querySelector("small[role]");
  file.disabled = !supportsBlobs;
  function refresh(message) {
    enabled.parentElement.hidden = test.hidden = remove.hidden = !sound;
    file.previousElementSibling.textContent = sound ? "Change" : "Choose audio";
    enabled.checked = !!sound?.enabled;
    enabled.disabled = test.disabled = remove.disabled = !sound;
    status.textContent =
      message ??
      sound?.file.name ??
      (supportsBlobs
        ? "Choose a short clip to get started."
        : "Audio storage requires IndexedDB.");
  }
  function stop() {
    clearTimeout(timer);
    remaining = 0;
    player?.pause();
  }
  function dispose(audio) {
    if (audio) URL.revokeObjectURL(audio.src);
  }
  function prepare(blob) {
    const audio = new Audio(URL.createObjectURL(blob));
    audio.onended = () => {
      if (player === audio && --remaining > 0) timer = setTimeout(play, 250);
    };
    return audio;
  }
  function play() {
    const current = player;
    current.currentTime = 0;
    current
      .play()
      .then(() => {
        if (player === current) refresh();
      })
      .catch((error) => {
        if (current !== player || error.name === "AbortError") return;
        stop();
        refresh("Playback blocked or unavailable. Allow audio and press Test.");
      });
  }
  function ring(count) {
    stop();
    remaining = count;
    play();
  }
  if (sound) player = prepare(sound.file);
  refresh();
  file.onchange = () => {
    const clip = file.files[0];
    if (!clip) return;
    file.value = "";
    file.disabled = true;
    const candidate = prepare(clip);
    candidate.onerror = () => {
      file.disabled = false;
      dispose(candidate);
      refresh("Cannot play this file. Try MP3 or WAV.");
    };
    candidate.onloadeddata = () => {
      candidate.onloadeddata = candidate.onerror = null;
      file.disabled = false;
      stop();
      dispose(player);
      player = candidate;
      sound = { file: clip, enabled: true };
      write({ orbitChime: sound });
      refresh();
    };
  };
  enabled.onchange = () => {
    sound.enabled = enabled.checked;
    if (!sound.enabled) stop();
    write({ orbitChime: sound });
  };
  test.onclick = () => ring(1);
  remove.onclick = () => {
    stop();
    dispose(player);
    player = null;
    sound = null;
    write({ orbitChime: null });
    refresh();
  };
  return {
    panel,
    tick(date, minute) {
      const current = Math.floor(date.getTime() / 60000);
      if (current === lastMinute) return;
      lastMinute = current;
      if (sound?.enabled && minute % 15 === 0) ring((minute % 60) / 15 || 4);
    },
  };
}
