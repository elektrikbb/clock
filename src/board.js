import "./board.css";

export function createBoard(saved, write, supportsBlobs) {
  const notes = (typeof saved === "string" ? JSON.parse(saved) : saved) ?? [];
  const board = document.createElement("div");
  board.className = "board";
  board.innerHTML = `<div class="paper"></div>
<div class="boardHint"><h2>Your whiteboard</h2>Double-click to write or paste an image or video<br>Drag the canvas to pan · Scroll to zoom</div>
<div class="boardBar"><button class="primary">+ Note</button><button title="Add image or video">Media</button><input type="file" hidden accept="image/*,video/*"><button title="Zoom out">−</button><output></output><button title="Zoom in">+</button><button title="Fit all notes">Fit</button></div>`;
  const [paper, hint, bar] = board.children;
  const [add, upload, minus, plus, fit] = bar.querySelectorAll("button");
  const file = bar.querySelector("input");
  let x = 0,
    y = 0,
    z = 1,
    drag;
  const cards = new Map();
  const save = () => write({ orbitBoard: notes });
  function view() {
    paper.style.transform = `translate(${x}px,${y}px) scale(${z})`;
    board.style.backgroundPosition = `${x}px ${y}px`;
    board.style.backgroundSize = 24 * z + "px " + 24 * z + "px";
    bar.querySelector("output").value = Math.round(z * 100) + "%";
  }
  function noteBounds() {
    if (!notes.length) return null;
    let l = Infinity,
      t = Infinity,
      r = -Infinity,
      b = -Infinity;
    for (const [n, el] of cards) {
      l = Math.min(l, n.x - 42);
      t = Math.min(t, n.y - 42);
      r = Math.max(r, n.x + el.offsetWidth + 42);
      b = Math.max(b, n.y + el.offsetHeight + 42);
    }
    return { l, t, w: r - l, h: b - t };
  }
  function position(n, el) {
    el.style.transform = `translate(${n.x}px,${n.y}px)`;
  }
  const prompt = document.createElement("dialog");
  prompt.className = "deleteNote";
  prompt.setAttribute("aria-labelledby", "deleteNoteTitle");
  prompt.innerHTML = `<form method="dialog"><h2 id="deleteNoteTitle">Delete this note?</h2><p>This will remove it from your whiteboard.</p><div class="row"><button value="cancel" autofocus>Cancel</button><button value="delete">Delete note</button></div></form>`;
  board.append(prompt);
  const visible = new Set();
  const paused = new WeakSet();
  function sync(video) {
    if (
      !visible.has(video) ||
      paused.has(video) ||
      document.hidden ||
      !document.hasFocus() ||
      !board.offsetWidth
    )
      return video.pause();
    video.play().catch(() => {});
  }
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting && target.isConnected) visible.add(target);
      else visible.delete(target);
      sync(target);
    }
  });
  window.addEventListener("blur", () => visible.forEach((v) => v.pause()));
  window.addEventListener("focus", () => visible.forEach(sync));
  document.addEventListener("visibilitychange", () => visible.forEach(sync));
  function movie(video) {
    const frame = document.createElement("div");
    frame.className = "movie";
    const sound = document.createElement("button");
    sound.className = "movieSound";
    video.muted = true;
    video.loop = true;
    video.tabIndex = 0;
    video.setAttribute("role", "button");
    function update() {
      sound.title = video.muted ? "Unmute" : "Mute";
      sound.setAttribute("aria-label", sound.title);
      sound.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4 5 9H2v6h3l6 5z"/><path d="${video.muted ? "M16 9l6 6m0-6-6 6" : "M15 8q4 4 0 8m3-11q7 7 0 14"}"/></svg>`;
      video.setAttribute(
        "aria-label",
        video.paused ? "Play video" : "Pause video",
      );
    }
    sound.onclick = () => {
      video.muted = !video.muted;
      update();
    };
    video.onclick = () => {
      if (video.paused) paused.delete(video);
      else paused.add(video);
      sync(video);
    };
    video.onkeydown = (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        video.click();
      }
    };
    video.onplay = video.onpause = update;
    update();
    frame.append(video, sound);
    observer.observe(video);
    return frame;
  }
  function card(n) {
    const el = document.createElement("div");
    el.className = "sticky";
    el.innerHTML = `<div class="noteGrip" title="Drag to move"><i></i><button title="Delete note">×</button></div><textarea aria-label="Note text" placeholder="Write a note…" rows="1"></textarea>`;
    el.style.background = n.color;
    const text = el.lastChild;
    text.value = n.text;
    if (n.image) {
      const video =
        n.image instanceof Blob
          ? n.image.type.startsWith("video/")
          : n.image.startsWith("data:video/");
      const img = video ? document.createElement("video") : new Image();
      if (video) {
        img.playsInline = true;
        img.preload = "metadata";
        img.onerror = () => {
          text.placeholder = "Video unavailable. Try MP4 or WebM.";
        };
      }
      img.src =
        n.image instanceof Blob ? URL.createObjectURL(n.image) : n.image;
      img.alt = "Pasted image";
      img.draggable = false;
      el.insertBefore(video ? movie(img) : img, text);
      text.placeholder = "Add a caption…";
    }
    el.querySelector("button").onclick = () => {
      if (!n.text && !n.image) return remove();
      prompt.returnValue = "";
      prompt.onclose = () => {
        if (prompt.returnValue === "delete") remove();
      };
      prompt.showModal();
    };
    function remove() {
      notes.splice(notes.indexOf(n), 1);
      cards.delete(n);
      if (n.image instanceof Blob)
        URL.revokeObjectURL(el.querySelector("img,video").src);
      const movieEl = el.querySelector("video");
      if (movieEl) {
        observer.unobserve(movieEl);
        visible.delete(movieEl);
        movieEl.pause();
      }
      el.remove();
      hint.hidden = !!notes.length;
      save();
    }
    text.oninput = () => {
      n.text = text.value;
      resize(text);
      save();
    };
    cards.set(n, el);
    paper.append(el);
    position(n, el);
    resize(text);
    return text;
  }
  function resize(text) {
    text.style.height = "auto";
    text.style.height = text.scrollHeight + "px";
  }
  function create(
    px = board.clientWidth / 2,
    py = board.clientHeight / 2,
    image = "",
    text = "",
  ) {
    const n = {
      x: (px - x) / z - 120,
      y: (py - y) / z - 80,
      image,
      text,
      color: ["#fff1a9", "#c4f4df", "#ffd7d1", "#d8e3ff"][notes.length % 4],
    };
    while (
      notes.some((a) => Math.abs(a.x - n.x) < 25 && Math.abs(a.y - n.y) < 25)
    ) {
      n.x += 32;
      n.y += 32;
    }
    notes.push(n);
    const input = card(n);
    hint.hidden = true;
    save();
    if (!image) input.focus({ preventScroll: true });
  }
  function zoom(
    factor,
    px = board.clientWidth / 2,
    py = board.clientHeight / 2,
  ) {
    const next = Math.min(5, Math.max(0.02, z * factor));
    x = px - ((px - x) * next) / z;
    y = py - ((py - y) * next) / z;
    z = next;
    view();
  }
  fit.onclick = () => {
    const bounds = noteBounds();
    if (bounds) {
      const { l, t, w, h } = bounds;
      z = Math.min(1, board.clientWidth / w, (board.clientHeight - 80) / h);
      x = board.clientWidth / 2 - (l + w / 2) * z;
      y = (board.clientHeight - 80) / 2 - (t + h / 2) * z;
    } else {
      x = y = 0;
      z = 1;
    }
    view();
  };
  plus.onclick = () => zoom(1.25);
  minus.onclick = () => zoom(0.8);
  add.onclick = () => create();
  board.onwheel = (e) => {
    e.preventDefault();
    const rect = board.getBoundingClientRect();
    zoom(
      Math.exp(-Math.sign(e.deltaY) * 0.14),
      e.clientX - rect.left,
      e.clientY - rect.top,
    );
  };
  board.ondblclick = (e) => {
    if (e.target === board) create(e.offsetX, e.offsetY);
  };
  // Some browsers dispatch selection paste just after the middle button is released.
  let blockUntil = 0;
  const suppressPaste = () => drag?.panning || performance.now() < blockUntil;
  document.addEventListener("keydown", () => {
    blockUntil = 0;
  });
  board.onauxclick = (e) => {
    if (e.button === 1 && suppressPaste()) e.preventDefault();
  };
  board.onpointerdown = (e) => {
    blockUntil = 0;
    if (
      !e.isPrimary ||
      e.button > 1 ||
      e.target.closest("button,.boardBar,dialog,video") ||
      (!e.button && e.target.matches("textarea"))
    )
      return;
    e.preventDefault();
    document.activeElement.blur();
    const el = !e.button && e.target.closest(".sticky");
    const n = el && notes.find((a) => cards.get(a) === el);
    if (n) {
      notes.splice(notes.indexOf(n), 1);
      notes.push(n);
      paper.append(el);
    }
    drag = {
      middle: e.button === 1,
      n,
      el,
      dx: e.clientX,
      dy: e.clientY,
      ox: n ? n.x : x,
      oy: n ? n.y : y,
    };
    board.setPointerCapture(e.pointerId);
  };
  board.onpointermove = (e) => {
    if (!drag || !board.hasPointerCapture(e.pointerId)) return;
    const { n, el, dx, dy, ox, oy } = drag;
    if (drag.middle && !drag.panning) {
      if (Math.hypot(e.clientX - dx, e.clientY - dy) < 4) return;
      drag.panning = true;
    }
    if (n) {
      n.x = ox + (e.clientX - dx) / z;
      n.y = oy + (e.clientY - dy) / z;
      position(n, el);
    } else {
      x = ox + e.clientX - dx;
      y = oy + e.clientY - dy;
      view();
    }
  };
  board.onpointerup = (e) => {
    if (e.button === 1 && drag?.panning) {
      e.preventDefault();
      blockUntil = performance.now() + 350;
    }
  };
  board.onlostpointercapture = () => {
    if (drag?.n) save();
    drag = null;
  };
  const isMedia = (f) =>
    f.type.startsWith("image/") || f.type.startsWith("video/");
  function mediaNote(blob) {
    if (!blob || !isMedia(blob)) return;
    if (supportsBlobs)
      return create(undefined, undefined, blob.slice(0, blob.size, blob.type));
    const reader = new FileReader();
    reader.onload = () => create(undefined, undefined, reader.result);
    reader.readAsDataURL(blob);
  }
  upload.onclick = () => file.click();
  file.onchange = () => {
    mediaNote(file.files[0]);
    file.value = "";
  };
  document.addEventListener("paste", (e) => {
    if (!board.offsetWidth || document.querySelector("dialog[open]")) return;
    if (suppressPaste()) {
      e.preventDefault();
      return;
    }
    const media = [...e.clipboardData.files].filter(isMedia);
    if (media.length) {
      e.preventDefault();
      media.forEach(mediaNote);
    } else if (!e.target.matches("textarea,input")) {
      const text = e.clipboardData.getData("text/plain");
      if (text) {
        e.preventDefault();
        create(undefined, undefined, "", text);
      }
    }
  });
  let first = true;
  return (parent) => {
    if (board.parentElement !== parent) parent.replaceChildren(board);
    visible.forEach(sync);
    if (first) {
      notes.forEach(card);
      first = false;
      hint.hidden = !!notes.length;
      fit.onclick();
    } else {
      for (const el of cards.values()) resize(el.lastChild);
      view();
    }
  };
}
