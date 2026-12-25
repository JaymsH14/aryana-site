const ADULT_LINKS = new Set(["patreon"]);

// links.js sits in assets/js/, so two folders up is this site's own root, wherever it is hosted or opened.
const SITE_ROOT = new URL("../../", document.querySelector('script[src*="/js/links.js"]').src);

/** Tag web links so each platform's stats show the visit came from this site. */
function tagged(key) {
  const url = new URL(LINKS[key], SITE_ROOT); // "aryana/" or "../": a sister site or the studio, from this site's root
  if (url.protocol === "file:" && url.pathname.endsWith("/")) url.pathname += "index.html"; // files have no server to add it
  if (!url.protocol.startsWith("http") || url.href.startsWith(SITE_ROOT.href)) return url.href; // files, and this site's own pages
  url.searchParams.set("utm_source", "aryanasite");
  url.searchParams.set("utm_medium", "website");
  url.searchParams.set("utm_campaign", key);
  return url.href;
}

/** Point an element at a links.js entry, opening web links in a new tab. */
function setLink(el, key) {
  if (key === "email") { el.href = "#contact"; return; } // opens the contact form (setupContact)
  el.href = tagged(key);
  el.toggleAttribute("data-adult", ADULT_LINKS.has(key));
  if (el.href.startsWith("mailto:")) return;
  if (new URL(el.href).origin === location.origin) return; // the studio and sister sites open in the same tab
  el.target = "_blank";
  el.rel = "noopener";
}

/** Fill every data-link href from links.js. */
function applyLinks() {
  document.querySelectorAll("[data-link]").forEach((el) => setLink(el, el.dataset.link));
}

/** Ask once for 18+ before following any data-adult link; remember a yes. */
function setupAgeGate() {
  const gate = document.getElementById("gate");
  let pending = null;

  const confirmed = () => {
    try { return localStorage.getItem("aryana-18") === "yes"; } catch { return false; }
  };

  // One listener for the whole page, so links that change later (the photo viewer) are covered.
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-adult]");
    if (!link || confirmed()) return;
    event.preventDefault();
    pending = link.href;
    gate.showModal();
  });

  gate.addEventListener("close", () => {
    if (gate.returnValue !== "yes") return;
    try { localStorage.setItem("aryana-18", "yes"); } catch {}
    window.open(pending, "_blank", "noopener");
  });
}

/** Set the viewer's button from the photo's data-cta; default to the bundles. */
function setCta(cta, figure) {
  cta.removeAttribute("target");
  if (figure.dataset.cta) {
    setLink(cta, figure.dataset.cta);
    cta.textContent = figure.dataset.ctaText;
  } else {
    cta.href = "index.html#bundles";
    cta.removeAttribute("data-adult");
    cta.textContent = "Shop my bundles";
  }
}

/** Let keyboards and screen readers open a photo too. */
function makeTappable(photo) {
  photo.tabIndex = 0;
  photo.setAttribute("role", "button");
}

/** Tap a photo to view it full size, with its own call to action; arrows, keys and swipe to move. */
function setupLightbox() {
  const box = document.getElementById("lightbox");
  if (!box) return; // legal pages and 404 have no photos and no viewer
  const isPhoto = ".roll-grid img";
  let photos = []; // read on opening: the photo booth swaps photos in and out
  const img = box.querySelector("img");
  const caption = box.querySelector("figcaption");
  const cta = box.querySelector(".lb-cta");
  let index = 0;

  const show = (i) => {
    index = (i + photos.length) % photos.length;
    const figure = photos[index].closest("figure");
    img.src = photos[index].src;
    img.alt = photos[index].alt;
    caption.textContent = figure.querySelector("figcaption").textContent;
    setCta(cta, figure);
  };

  const open = (photo) => {
    photos = [...document.querySelectorAll(isPhoto)];
    show(photos.indexOf(photo));
    box.showModal();
  };
  document.querySelectorAll(isPhoto).forEach(makeTappable);
  document.addEventListener("click", (event) => { if (event.target.matches(isPhoto)) open(event.target); });
  document.addEventListener("keydown", (event) => {
    if (!event.target.matches(isPhoto) || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    open(event.target);
  });

  cta.addEventListener("click", () => { if (cta.target !== "_blank") box.close(); });
  box.querySelector(".lb-close").addEventListener("click", () => box.close());
  box.querySelector(".lb-prev").addEventListener("click", () => show(index - 1));
  box.querySelector(".lb-next").addEventListener("click", () => show(index + 1));
  box.addEventListener("click", (event) => { if (event.target === box) box.close(); });
  box.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
  });

  let startX = 0;
  box.addEventListener("touchstart", (event) => { startX = event.touches[0].clientX; }, { passive: true });
  box.addEventListener("touchend", (event) => {
    const dx = event.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
  });
}

/** Play lazy clips (camera roll, After dark) only while they are on screen, so they don't download up front. */
function setupClips() {
  const watcher = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    // play() rejects when a fast scroll pauses it first; that is expected, not an error.
    if (isIntersecting) target.play().catch(() => {});
    else target.pause();
  }), { rootMargin: "200px" });
  document.querySelectorAll("video[preload=none]").forEach((video) => watcher.observe(video));
}

/** Photo booth: the button counts down, flashes, and a fresh strip prints in place of the first one. */
function setupBooth() {
  const press = document.querySelector(".booth-press");
  if (!press) return;
  const button = press.querySelector("button");
  const status = press.querySelector("[role=status]");
  const label = button.textContent;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const waiting = [...document.importNode(document.getElementById("more-strips").content, true).children];
  const wait = (ms) => new Promise((done) => setTimeout(done, still.matches ? 0 : ms));
  press.hidden = false;

  button.addEventListener("click", async () => {
    if (button.ariaDisabled === "true") return; // still printing
    button.ariaDisabled = "true";
    const next = waiting.shift();
    const photos = [...next.querySelectorAll("img")];
    const ready = Promise.all(photos.map((photo) => photo.decode().catch(() => {}))); // a photo that fails still prints
    for (const count of ["3", "2", "1"]) { button.textContent = count; await wait(420); }
    await ready;
    const old = document.querySelector(".strip");
    old.classList.add("is-flash");
    await wait(160);
    old.classList.remove("is-flash");
    photos.forEach(makeTappable);
    old.replaceWith(next);
    waiting.push(old);
    status.textContent = `New strip: ${[...next.querySelectorAll("figcaption")].map((c) => c.textContent).join(", ")}`;
    button.textContent = label;
    button.ariaDisabled = "false";
  });
}

const CONTACT_TOPICS = {
  collab: "Collab or brand work",
  question: "Question",
  permission: "Permission to use content",
  report: "Report stolen content",
  privacy: "Privacy request",
  other: "Something else",
};

/**
 * Email links open a short contact form. FormSubmit (LINKS.email) emails each message on, so the
 * address never shows on the page. A link's data-topic preselects the topic.
 */
function setupContact() {
  const box = document.createElement("dialog");
  box.className = "gate contact";
  const options = Object.entries(CONTACT_TOPICS).map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
  box.innerHTML = `
    <form>
      <h2>Say hi, babe</h2>
      <label>What's it about?<select name="topic">${options}</select></label>
      <label>Your email<input type="email" name="email" required autocomplete="email" placeholder="you@example.com"></label>
      <label>Message<textarea name="message" rows="4" maxlength="500" required placeholder="Keep it short and sweet."></textarea></label>
      <input class="contact-trap" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p class="contact-status" role="status"></p>
      <div class="gate-actions">
        <button class="btn btn-red" type="submit">Send</button>
        <button class="btn btn-ghost-dark" type="button">Cancel</button>
      </div>
      <button class="contact-close" type="button" aria-label="Close">&times;</button>
    </form>`;
  document.body.append(box);
  const form = box.querySelector("form");
  const status = box.querySelector(".contact-status");
  const send = box.querySelector("[type=submit]");
  let closing;

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[data-link="email"]');
    if (!link) return;
    event.preventDefault();
    form.topic.value = link.dataset.topic || "question";
    clearTimeout(closing);
    status.textContent = "";
    box.showModal();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const topic = CONTACT_TOPICS[form.topic.value];
    data.set("topic", topic);
    data.set("_subject", `${topic} - Aryana Cortez website`);
    status.textContent = "Sending...";
    send.disabled = true; // one press, one message
    if (await sendForm(LINKS.email, data)) {
      form.reset();
      status.textContent = "Thanks! Your message is on its way.";
      closing = setTimeout(() => box.close(), 2500);
    } else {
      status.textContent = "That didn't send. Please try again in a minute.";
    }
    send.disabled = false;
  });
  box.querySelectorAll('button[type="button"]').forEach((button) => button.addEventListener("click", () => box.close()));
}

/** Send a form to FormSubmit. It can refuse a message and still answer 200, so read its own success flag. */
async function sendForm(url, data) {
  const response = await fetch(url, { method: "POST", headers: { Accept: "application/json" }, body: data }).catch(() => null);
  const result = await response?.json().catch(() => null);
  if (String(result?.success) === "true") return true;
  console.warn("Form not sent:", result?.message ?? "no answer from FormSubmit");
  return false;
}

/**
 * Discourage saving photos and clips: no right-click or long-press menu and no dragging on media,
 * no download or picture-in-picture button on clips. Delegated, so media added later is covered too.
 * A deterrent, not real protection.
 */
function protectMedia() {
  const onMedia = (event) => event.target.closest("img, video, picture");
  document.addEventListener("contextmenu", (event) => { if (onMedia(event)) event.preventDefault(); });
  document.addEventListener("dragstart", (event) => { if (onMedia(event)) event.preventDefault(); });
  const lockClip = (video) => { video.controlsList?.add("nodownload"); video.disablePictureInPicture = true; };
  document.querySelectorAll("video").forEach(lockClip);
  document.addEventListener("play", (event) => lockClip(event.target), true);
}

protectMedia(); // first, so a later error cannot skip it
applyLinks();
setupAgeGate();
setupLightbox();
setupClips();
setupBooth();
setupContact();
addEventListener("load", () => document.documentElement.classList.add("is-loaded"));
