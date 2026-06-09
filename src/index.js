export default {
  async fetch() {
    // The Worker serves one static HTML page; all radar navigation runs in the browser.
    return new Response(PAGE, {
      headers: {
        "content-type": "text/html; charset=UTF-8",
        "cache-control": "no-store",
      },
    });
  },
};

const PAGE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Hong Kong Observatory Radar</title>
  <style>
    :root {
      color-scheme: light;
      font-family: Arial, Helvetica, sans-serif;
      background: #f4f6f8;
      color: #1f2933;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      min-height: 100vh;
    }

    main {
      width: 100%;
      margin: 0 auto;
      padding: 12px 10px 18px;
    }

    h1 {
      margin: 0 0 8px;
      text-align: center;
      font-size: clamp(24px, 4vw, 36px);
      font-weight: 700;
    }

    .time-text {
      margin: 0 0 10px;
      text-align: center;
      font-size: 18px;
      color: #4a5562;
    }

    .radars {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      align-items: stretch;
    }

    .radar-panel {
      display: flex;
      min-width: 0;
      flex-direction: column;
      background: #ffffff;
      border: 1px solid #d8dee6;
      border-radius: 8px;
      padding: 8px;
      box-shadow: 0 1px 3px rgb(15 23 42 / 10%);
    }

    .radar-title {
      margin: 0 0 8px;
      text-align: center;
      font-size: 20px;
      font-weight: 700;
    }

    .radar-image {
      display: block;
      width: 100%;
      height: min(calc(100vh - 185px), calc((100vw - 64px) / 3));
      min-height: 280px;
      object-fit: contain;
      background: #e8edf2;
      border: 1px solid #c9d2dc;
    }

    .controls {
      width: min(600px, calc(100vw - 28px));
      margin: 14px auto 0;
      text-align: center;
    }

    input[type="range"] {
      width: 100%;
      margin: 0;
      cursor: pointer;
      touch-action: pan-x;
    }

    .buttons {
      display: flex;
      justify-content: center;
      gap: 18px;
      margin-top: 14px;
    }

    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 64px;
      height: 48px;
      border: 1px solid #9aa8b6;
      border-radius: 8px;
      background: #ffffff;
      color: #1f2933;
      cursor: pointer;
      box-shadow: 0 1px 2px rgb(15 23 42 / 12%);
    }

    button:hover {
      background: #eef4fb;
    }

    button:disabled {
      cursor: wait;
      opacity: 0.65;
    }

    button svg {
      width: 30px;
      height: 30px;
      stroke-width: 2.4;
    }

    .status {
      min-height: 24px;
      margin-top: 10px;
      font-size: 16px;
      color: #6b2737;
    }

    @media (max-width: 820px) {
      .radars {
        grid-template-columns: 1fr;
      }

      .radar-panel {
        max-width: 520px;
        margin: 0 auto;
      }

      .radar-image {
        height: auto;
        min-height: 0;
        aspect-ratio: 1 / 1;
      }
    }

    @media (max-width: 1024px) {
      main {
        padding-bottom: 150px;
      }

      .controls {
        position: fixed;
        right: 0;
        bottom: 0;
        left: 0;
        z-index: 10;
        width: 100%;
        margin: 0;
        padding: 14px 14px calc(14px + env(safe-area-inset-bottom));
        background: rgb(244 246 248 / 96%);
        border-top: 1px solid #d8dee6;
        box-shadow: 0 -2px 8px rgb(15 23 42 / 12%);
      }

      .controls input[type="range"] {
        display: block;
        width: min(600px, 100%);
        margin: 0 auto;
      }

      .buttons {
        margin-top: 12px;
      }

      .status {
        margin-top: 8px;
      }
    }
  </style>
</head>
<body>
  <main>
    <h1>Hong Kong Observatory Radar</h1>
    <p id="timeText" class="time-text">Loading radar images...</p>

    <section class="radars" aria-label="Radar images">
      <article class="radar-panel">
        <h2 class="radar-title">64 km</h2>
        <img id="radar064" class="radar-image" alt="64 km radar image">
      </article>
      <article class="radar-panel">
        <h2 class="radar-title">128 km</h2>
        <img id="radar128" class="radar-image" alt="128 km radar image">
      </article>
      <article class="radar-panel">
        <h2 class="radar-title">256 km</h2>
        <img id="radar256" class="radar-image" alt="256 km radar image">
      </article>
    </section>

    <section class="controls" aria-label="Radar time controls">
      <input id="timeSlider" type="range" min="0" max="29" value="29" aria-label="Radar time">
      <div class="buttons">
        <button id="prevButton" type="button" aria-label="Previous radar image" title="Previous image">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M15 18l-6-6 6-6"></path>
          </svg>
        </button>
        <button id="nextButton" type="button" aria-label="Next radar image" title="Next image">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M9 18l6-6-6-6"></path>
          </svg>
        </button>
      </div>
      <div id="status" class="status" role="status" aria-live="polite"></div>
    </section>
  </main>

  <script>
    const ranges = ["064", "128", "256"];

    // HKO radar images are published on a six-minute cadence:
    // 00, 06, 12, 18, 24, 30, 36, 42, 48, and 54 minutes.
    const stepMs = 6 * 60 * 1000;
    const refreshMs = 6 * 60 * 1000;

    // The slider always starts with 30 positions: 3 hours of six-minute images.
    // Index 29 is the right side of the slider and represents the latest image.
    let latestTime = roundDownToSixMinutes(new Date());
    let currentIndex = 29;
    let loading = false;

    const slider = document.getElementById("timeSlider");
    const timeText = document.getElementById("timeText");
    const status = document.getElementById("status");
    const prevButton = document.getElementById("prevButton");
    const nextButton = document.getElementById("nextButton");
    const images = {
      "064": document.getElementById("radar064"),
      "128": document.getElementById("radar128"),
      "256": document.getElementById("radar256"),
    };

    function roundDownToSixMinutes(date) {
      const rounded = new Date(date);
      rounded.setSeconds(0, 0);
      rounded.setMinutes(Math.floor(rounded.getMinutes() / 6) * 6);
      return rounded;
    }

    function dateForIndex(index) {
      return new Date(latestTime.getTime() - (29 - index) * stepMs);
    }

    function pad(value) {
      return String(value).padStart(2, "0");
    }

    function hkoStamp(date) {
      // HKO filenames use Hong Kong local time, regardless of the visitor's timezone.
      const hkt = toHongKongDate(date);
      return [
        hkt.getUTCFullYear(),
        pad(hkt.getUTCMonth() + 1),
        pad(hkt.getUTCDate()),
        pad(hkt.getUTCHours()),
        pad(hkt.getUTCMinutes()),
      ].join("");
    }

    function displayStamp(date) {
      // Display the same Hong Kong time used in the image filename.
      const hkt = toHongKongDate(date);
      return [
        hkt.getUTCFullYear(),
        "-",
        pad(hkt.getUTCMonth() + 1),
        "-",
        pad(hkt.getUTCDate()),
        " ",
        pad(hkt.getUTCHours()),
        ":",
        pad(hkt.getUTCMinutes()),
      ].join("");
    }

    function toHongKongDate(date) {
      // Convert an absolute timestamp to HKT fields by shifting to UTC+8
      // and reading with UTC getters to avoid browser timezone differences.
      return new Date(date.getTime() + 8 * 60 * 60 * 1000);
    }

    function radarUrl(range, date) {
      // Example: /rad_064_png/2d064nradar_202605211612.jpg
      const stamp = hkoStamp(date);
      return "https://www.hko.gov.hk/wxinfo/radars/rad_" + range + "_png/2d" + range + "nradar_" + stamp + ".jpg";
    }

    function preloadImage(url) {
      // Browser image loading is used as a simple existence check.
      // If HKO returns 404, onerror runs and the caller keeps the current state.
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(url);
        img.onerror = () => reject(new Error("Image not found"));
        img.src = url;
      });
    }

    async function timeExists(date) {
      // Treat a timestamp as available only when all three ranges exist.
      const urls = ranges.map((range) => radarUrl(range, date));
      await Promise.all(urls.map(preloadImage));
      return urls;
    }

    function setBusy(isBusy) {
      loading = isBusy;
      prevButton.disabled = isBusy;
      nextButton.disabled = isBusy;
    }

    function renderIndex(nextIndex) {
      // Slider dragging should feel immediate, so this does not check for 404.
      // The previous/next buttons call showIndex first when they need protection.
      const nextDate = dateForIndex(nextIndex);
      ranges.forEach((range) => {
        images[range].src = radarUrl(range, nextDate);
      });
      currentIndex = nextIndex;
      if (currentIndex < Number(slider.min)) slider.min = String(currentIndex);
      if (currentIndex > Number(slider.max)) slider.max = String(currentIndex);
      slider.value = String(currentIndex);
      timeText.textContent = "Radar time: " + displayStamp(nextDate);
    }

    async function showIndex(nextIndex, messageWhenMissing) {
      // Button navigation checks image availability before changing the page.
      if (loading) return;
      const oldIndex = currentIndex;
      setBusy(true);
      status.textContent = "";

      const nextDate = dateForIndex(nextIndex);
      try {
        await timeExists(nextDate);
        renderIndex(nextIndex);
      } catch (error) {
        slider.value = String(oldIndex);
        status.textContent = messageWhenMissing;
      } finally {
        setBusy(false);
      }
    }

    slider.addEventListener("input", () => {
      status.textContent = "";
      renderIndex(Number(slider.value));
    });

    prevButton.addEventListener("click", () => {
      showIndex(currentIndex - 1, "The previous radar image is not available.");
    });

    nextButton.addEventListener("click", () => {
      showIndex(currentIndex + 1, "The next radar image is not available yet.");
    });

    async function start() {
      // HKO can publish a few minutes after the clock reaches the next six-minute slot.
      // Search backwards so the first view opens on the latest available image.
      setBusy(true);
      for (let attempt = 0; attempt < 30; attempt += 1) {
        try {
          await timeExists(latestTime);
          renderIndex(currentIndex);
          status.textContent = "";
          setBusy(false);
          return;
        } catch (error) {
          latestTime = new Date(latestTime.getTime() - stepMs);
        }
      }
      timeText.textContent = "Radar images are not available now.";
      status.textContent = "Please try again later.";
      setBusy(false);
    }

    // Refresh the whole page every six minutes so the right side of the slider
    // advances to the latest available radar time.
    window.setTimeout(() => {
      window.location.reload();
    }, refreshMs);

    start();
  </script>
</body>
</html>`;
