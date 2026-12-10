/**
 * MemoriesGallery — IndexedDB-backed photo gallery with 6 bespoke SVG
 * romantic art placeholders, per-card photo replacement, bulk upload,
 * automatic mobile image optimization, and lightbox viewer.
 */
(function () {
  'use strict';

  const DB_NAME = 'AyeshaBirthdayMemoriesDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'memories';

  const DEFAULT_MEMORIES = [
    { id: 'mem-1', caption: 'The Moment You Smiled', artIndex: 0, imageData: null },
    { id: 'mem-2', caption: 'Midnight Conversations', artIndex: 1, imageData: null },
    { id: 'mem-3', caption: 'My Favorite Person', artIndex: 2, imageData: null },
    { id: 'mem-4', caption: 'Miles Apart, Hearts Together', artIndex: 3, imageData: null },
    { id: 'mem-5', caption: 'Endless Happiness', artIndex: 4, imageData: null },
    { id: 'mem-6', caption: 'Forever & Always', artIndex: 5, imageData: null }
  ];

  function createPlaceholderSVG(index) {
    const palettes = [
      ['#2d0a1c', '#831843', '#e8b4b8'],
      ['#1b0816', '#9d174d', '#d4a373'],
      ['#240716', '#be185d', '#fbe4d8'],
      ['#150610', '#831843', '#f9a8d4'],
      ['#28091a', '#9d174d', '#e8b4b8'],
      ['#1e0814', '#be185d', '#d4a373']
    ];
    const [bg1, bg2, accent] = palettes[index % palettes.length];
    const uid = `g${index}`;

    return `
      <svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Romantic memory placeholder">
        <defs>
          <linearGradient id="bg-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${bg1}" />
            <stop offset="55%" stop-color="${bg2}" stop-opacity="0.55" />
            <stop offset="100%" stop-color="#090408" />
          </linearGradient>
          <radialGradient id="glow-${uid}" cx="50%" cy="42%" r="48%">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.38" />
            <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="500" fill="url(#bg-${uid})" />
        <circle cx="200" cy="215" r="150" fill="url(#glow-${uid})" />
        <rect x="22" y="22" width="356" height="456" rx="14" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5" />
        <circle cx="95" cy="95" r="2" fill="${accent}" opacity="0.7" />
        <circle cx="315" cy="120" r="2.5" fill="#fbe4d8" opacity="0.8" />
        <circle cx="130" cy="360" r="1.8" fill="${accent}" opacity="0.6" />
        <circle cx="285" cy="340" r="2.2" fill="#fbe4d8" opacity="0.7" />
        <path d="M200 282 C200 282 135 236 135 186 C135 158 157 138 182 138 C194 138 198 145 200 152 C202 145 206 138 218 138 C243 138 265 158 265 186 C265 236 200 282 200 282 Z"
              fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-width="2" />
        <text x="200" y="355" text-anchor="middle" fill="#fbe4d8" font-family="Georgia, serif" font-style="italic" font-size="18" opacity="0.9">
          Add Your Photo
        </text>
        <text x="200" y="382" text-anchor="middle" fill="${accent}" font-family="sans-serif" font-size="11" letter-spacing="3" opacity="0.7">
          TAP REPLACE ABOVE
        </text>
      </svg>
    `;
  }

  function openDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadMemories() {
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const items = req.result;
          if (items && items.length > 0) {
            items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            resolve(items);
          } else {
            resolve(DEFAULT_MEMORIES.map((m, idx) => ({ ...m, order: idx })));
          }
        };
        req.onerror = () => resolve(DEFAULT_MEMORIES.map((m, idx) => ({ ...m, order: idx })));
      });
    } catch {
      return DEFAULT_MEMORIES.map((m, idx) => ({ ...m, order: idx }));
    }
  }

  async function saveMemories(memories) {
    try {
      const db = await openDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      memories.forEach((m, idx) => {
        store.put({ ...m, order: idx });
      });
    } catch {
      // Fallback: keep in memory for this session
    }
  }

  function compressImageFile(file, maxDim = 1200) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  let memories = [];
  let replaceTargetId = null;
  let activeLightboxId = null;

  const gridEl = document.getElementById('memories-grid');
  const bulkInput = document.getElementById('bulk-upload-input');
  const singleInput = document.getElementById('single-replace-input');
  const resetBtn = document.getElementById('reset-gallery-btn');

  const lightboxModal = document.getElementById('lightbox-modal');
  const lightboxMedia = document.getElementById('lightbox-media');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxReplaceBtn = document.getElementById('lightbox-replace-btn');

  function renderGrid() {
    if (!gridEl) return;
    gridEl.innerHTML = '';

    memories.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'memory-card';
      card.setAttribute('role', 'listitem');

      const frame = document.createElement('div');
      frame.className = 'memory-frame';
      frame.setAttribute('tabindex', '0');
      frame.setAttribute('aria-label', `View memory: ${item.caption}`);

      if (item.imageData) {
        const img = document.createElement('img');
        img.src = item.imageData;
        img.alt = item.caption;
        img.loading = 'lazy';
        frame.appendChild(img);
      } else {
        frame.innerHTML = createPlaceholderSVG(item.artIndex ?? 0);
      }

      const replaceBtn = document.createElement('button');
      replaceBtn.type = 'button';
      replaceBtn.className = 'memory-replace-btn';
      replaceBtn.textContent = item.imageData ? 'Replace' : 'Add Photo';
      replaceBtn.setAttribute('aria-label', `Replace photo for ${item.caption}`);
      replaceBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerSingleReplace(item.id);
      });

      frame.addEventListener('click', () => openLightbox(item.id));
      frame.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(item.id);
        }
      });

      const caption = document.createElement('p');
      caption.className = 'memory-caption';
      caption.textContent = item.caption;

      card.appendChild(frame);
      card.appendChild(replaceBtn);
      card.appendChild(caption);
      gridEl.appendChild(card);
    });
  }

  function triggerSingleReplace(id) {
    replaceTargetId = id;
    if (singleInput) {
      singleInput.value = '';
      singleInput.click();
    }
  }

  function openLightbox(id) {
    const item = memories.find((m) => m.id === id);
    if (!item || !lightboxModal) return;

    activeLightboxId = id;
    lightboxMedia.innerHTML = '';
    if (item.imageData) {
      const img = document.createElement('img');
      img.src = item.imageData;
      img.alt = item.caption;
      lightboxMedia.appendChild(img);
    } else {
      lightboxMedia.innerHTML = createPlaceholderSVG(item.artIndex ?? 0);
    }

    lightboxCaption.textContent = item.caption;
    lightboxModal.hidden = false;
  }

  function stepLightbox(delta) {
    if (!activeLightboxId || !memories.length) return;
    const idx = memories.findIndex((m) => m.id === activeLightboxId);
    if (idx === -1) return;
    const nextIdx = (idx + delta + memories.length) % memories.length;
    openLightbox(memories[nextIdx].id);
  }

  function closeLightbox() {
    if (lightboxModal) {
      lightboxModal.hidden = true;
    }
    activeLightboxId = null;
  }

  async function init() {
    memories = await loadMemories();
    renderGrid();

    if (singleInput) {
      singleInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file || !replaceTargetId) return;

        try {
          const dataUrl = await compressImageFile(file);
          const target = memories.find((m) => m.id === replaceTargetId);
          if (target) {
            target.imageData = dataUrl;
            await saveMemories(memories);
            renderGrid();
            if (activeLightboxId === replaceTargetId) {
              openLightbox(replaceTargetId);
            }
          }
        } catch {
          // Ignore invalid image files
        }
        replaceTargetId = null;
      });
    }

    if (bulkInput) {
      bulkInput.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;

        for (const file of files) {
          try {
            const dataUrl = await compressImageFile(file);
            const emptySlot = memories.find((m) => !m.imageData);
            if (emptySlot) {
              emptySlot.imageData = dataUrl;
            } else {
              memories.push({
                id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                caption: 'Our Beautiful Memory ❤️',
                artIndex: memories.length % 6,
                imageData: dataUrl
              });
            }
          } catch {
            // Skip unreadable file
          }
        }

        await saveMemories(memories);
        renderGrid();
        bulkInput.value = '';
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        memories = DEFAULT_MEMORIES.map((m, idx) => ({ ...m, order: idx }));
        await saveMemories(memories);
        renderGrid();
      });
    }

    if (lightboxClose) {
      lightboxClose.addEventListener('click', closeLightbox);
    }
    if (lightboxPrev) {
      lightboxPrev.addEventListener('click', () => stepLightbox(-1));
    }
    if (lightboxNext) {
      lightboxNext.addEventListener('click', () => stepLightbox(1));
    }
    if (lightboxModal) {
      lightboxModal.addEventListener('click', (e) => {
        if (e.target === lightboxModal) closeLightbox();
      });
    }
    if (lightboxReplaceBtn) {
      lightboxReplaceBtn.addEventListener('click', () => {
        if (activeLightboxId) {
          triggerSingleReplace(activeLightboxId);
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (lightboxModal && !lightboxModal.hidden) {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') stepLightbox(-1);
        if (e.key === 'ArrowRight') stepLightbox(1);
      }
    });
  }

  window.MemoriesGallery = { init };
})();
