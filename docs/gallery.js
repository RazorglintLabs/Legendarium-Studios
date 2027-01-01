(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const html = document.documentElement;
  const rooms = all(".scene");
  const links = all(".chapters a");
  const menu = $("#primary");
  const toggle = $(".mobile-control");
  const studies = $(".studios");
  const dialog = $("dialog");
  const reading = $(".reading");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false;
  let active;
  let transition = 0;
  let focusOnReturn;
  let start;

  function motion() {
    html.classList.toggle("playing", !paused && !reduced.matches);
    $(".motion span").textContent = paused ? "Resume motion" : "Pause motion";
    $(".motion use").setAttribute("href", paused ? "#play" : "#pause");
  }
  reduced.addEventListener("change", motion);
  $(".motion").onclick = () => {
    paused = !paused;
    motion();
  };
  for (let i = 1; i < 44; i++) {
    const spark = document.createElement("i");
    spark.className = "mote";
    spark.style.cssText =
      "left:" +
      ((i * 37) % 100) +
      "%;top:" +
      (28 + ((i * 29) % 66)) +
      "%;--size:" +
      (1 + (i % 3) * 0.65) +
      "px;--drift:" +
      (((i * 67) % 109) - 54) +
      "px;--duration:" +
      (8 + (i % 9)) +
      "s;--delay:-" +
      i * 1.41 +
      "s";
    $(".ambience").append(spark);
  }
  // Align entrances and reflected highlights even when object-fit crops the lake.
  const water = document.createElement("div");
  water.className = "ripples";
  $(".ambience").append(water);
  const gates = all(".gates a");
  const painting = $("#arrival img:not(.previous)");
  const reflections = Array.from({ length: 66 }, (_, i) => {
    const ray = document.createElement("i");
    ray.style.cssText =
      "width:" +
      (8 + ((i * 7) % 22)) +
      "px;--duration:" +
      (2 + (i % 13) * 0.23) +
      "s;--delay:-" +
      i * 0.77 +
      "s";
    water.append(ray);
    return ray;
  });
  function align() {
    water.hidden = active !== rooms[0];
    water.style.visibility = water.hidden ? "hidden" : "visible";
    if (water.hidden || !painting.naturalWidth) return;
    const { width: w, height: h } = painting.getBoundingClientRect();
    const scale = Math.max(w / 800, h / 450);
    const ox =
      ((w - 800 * scale) *
        parseFloat(getComputedStyle(painting).objectPosition)) /
      100;
    const points =
      w < 701
        ? [
            [432, 218],
            [536, 157],
            [583, 251],
          ]
        : [
            [453, 218],
            [556, 162],
            [628, 253],
          ];
    const mobile = matchMedia(
      "(max-width:700px),(max-aspect-ratio:4/5)",
    ).matches;
    const top = $("header").offsetHeight;
    const edge = mobile ? $(".current .copy").offsetTop : $("footer").offsetTop;
    [...gates, ...reflections].forEach((el, i) => {
      const [x, y] = points[i] || [
        [366, 399, 420, 511, 558, 582, 721][i % 7] + (((i * 7) % 19) - 9),
        339 + ((i * 47) % 95),
      ];
      const px =
        i < 3 && mobile
          ? Math.max(50, Math.min(w - 50, x * scale + ox))
          : x * scale + ox;
      const py = i < 3 && mobile ? Math.min(edge - 36, y * scale) : y * scale;
      el.style.left = px + "px";
      el.style.top = py + "px";
      if (i < 3)
        el.hidden =
          px < 44 ||
          px > w - 44 ||
          py < top + 22 ||
          py > edge - 33 ||
          (!mobile && px < w * 0.49);
    });
  }
  painting.addEventListener("load", align);
  new ResizeObserver(align).observe(document.body);

  function navigation(open) {
    menu.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    $("use", toggle).setAttribute("href", open ? "#close" : "#menu");
    studies.open = open;
    if (open) $("summary").focus();
  }
  toggle.onclick = () => navigation(!menu.classList.contains("open"));
  function closeOutside(e) {
    if (!e.target.closest("header")) navigation(false);
    // Keep the mobile menu stable until the selected link receives its click.
    else if (!menu.classList.contains("open") && !e.target.closest(".studios,.mobile-control"))
      studies.open = false;
  }
  document.addEventListener("pointerdown", closeOutside);
  document.addEventListener("focusin", closeOutside);
  matchMedia("(max-width:880px)").addEventListener("change", () =>
    navigation(false),
  );

  function note(source) {
    if (!dialog.open) focusOnReturn = document.activeElement;
    const clone = source.cloneNode(true);
    clone.removeAttribute("id");
    $("h2", clone).id = "reading-title";
    reading.replaceChildren(clone);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $(".dismiss").focus({ preventScroll: true });
  }
  function dismiss() {
    dialog.close();
    if (focusOnReturn?.isConnected)
      focusOnReturn.focus({ preventScroll: true });
  }
  dialog.addEventListener("close", () => $("video", reading)?.pause());
  $(".dismiss").onclick = dismiss;
  dialog.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) dismiss();
  };

  function show(room, focus) {
    const ticket = ++transition;
    const photo = $("img:not(.previous)", room);
    photo.loading = "eager";
    const update = () => {
      if (ticket !== transition) return;
      const i = rooms.indexOf(room);
      const old = active;
      active = room;
      document.body.dataset.scene = room.id;
      for (const section of rooms) {
        section.classList.toggle("current", section === room);
        section.inert = section !== room;
        $(".previous", section)?.remove();
      }
      if (old && old !== room && html.classList.contains("playing")) {
        // Keep the previous painting visible while the next room fades in.
        const bg = $("img:not(.previous)", old);
        const backdrop = bg.cloneNode();
        backdrop.removeAttribute("loading");
        backdrop.className = "environment previous";
        backdrop.style.objectPosition = getComputedStyle(bg).objectPosition;
        backdrop.style.animation = "none";
        room.prepend(backdrop);
        setTimeout(() => backdrop.remove(), 750);
      }
      for (const a of all(".chapters a,#primary a")) {
        if (a.hash === "#" + room.id) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      }
      align();
      const strip = $(".chapters");
      strip.scrollLeft =
        links[i].offsetLeft -
        strip.offsetLeft -
        (strip.clientWidth - links[i].offsetWidth) / 2;
      if (focus) {
        const heading = $("h1,h2", room);
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      if (old && old !== room)
        $(".sr").textContent =
          "Scene " +
          (i + 1) +
          " of " +
          rooms.length +
          ": " +
          links[i].textContent;
      window.scrollTo(0, 0);
    };
    if (!active || photo.complete) update();
    else photo.decode().then(update, update);
  }
  function navigate(room, focus = false) {
    if (dialog.open) dialog.close();
    navigation(false);
    if (location.hash !== "#" + room.id) {
      try {
        history.pushState(null, "", "#" + room.id);
      } catch {
        location.hash = room.id;
      }
    }
    show(room, focus);
  }
  function fromHash() {
    const target = document.getElementById(location.hash.slice(1));
    if (dialog.open) dialog.close();
    navigation(false);
    show(rooms.includes(target) ? target : rooms[0], !!active);
    if (target?.matches(".notes article")) note(target);
  }
  function step(direction) {
    navigate(
      rooms[(rooms.indexOf(active) + direction + rooms.length) % rooms.length],
    );
  }
  $(".prev").onclick = () => step(-1);
  $(".next").onclick = () => step(1);
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (rooms.includes(target)) {
      e.preventDefault();
      navigate(target, !link.closest(".chapters"));
    } else if (target?.matches(".notes article")) {
      e.preventDefault();
      note(target);
    } else if (link.classList.contains("skip")) {
      e.preventDefault();
      $("main").focus();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") {
      const wasOpen = menu.classList.contains("open");
      if (wasOpen || studies.open) {
        navigation(false);
        (wasOpen ? toggle : $("summary")).focus();
      }
    }
    if (menu.classList.contains("open") || studies.open) return;
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    e.preventDefault();
    const i =
      (rooms.indexOf(active) +
        (e.key === "ArrowRight" ? 1 : -1) +
        rooms.length) %
      rooms.length;
    navigate(rooms[i]);
    links[i].focus({ preventScroll: true });
  });
  $("main").addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  $("main").addEventListener(
    "touchend",
    (e) => {
      const end = e.changedTouches[0];
      if (
        start &&
        Math.abs(start.clientY - end.clientY) < 52 &&
        Math.abs(start.clientX - end.clientX) > 85
      )
        step(start.clientX > end.clientX ? 1 : -1);
      start = null;
    },
    { passive: true },
  );
  window.addEventListener("hashchange", fromHash);
  html.classList.add("live");
  motion();
  fromHash();
})();
