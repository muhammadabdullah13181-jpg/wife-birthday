/**
 * App Controller — Orchestrates Asia/Karachi Countdown, Page Transitions,
 * Reveal Sequence, Interactive Cake Candles, Envelope, and Final Surprise.
 */
(function () {
  'use strict';

  // Pakistan Standard Time (Asia/Karachi) is permanently UTC+5 (no DST)
  const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;

  let currentPage = 1;
  let countdownFinished = false;
  let countdownInterval = null;
  let candlesBlown = false;

  const pages = Array.from(document.querySelectorAll('.page'));
  const chapterDots = Array.from(document.querySelectorAll('.chapter-dot'));
  const revealOverlay = document.getElementById('reveal-overlay');

  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMinutes = document.getElementById('cd-minutes');
  const cdSeconds = document.getElementById('cd-seconds');
  const cdStatus = document.getElementById('countdown-status');

  const musicToggleBtn = document.getElementById('music-toggle');
  const openSurpriseBtn = document.getElementById('open-surprise-btn');

  const birthdayCake = document.getElementById('birthday-cake');
  const blowCandlesBtn = document.getElementById('blow-candles-btn');
  const wishBanner = document.getElementById('wish-banner');

  const loveEnvelope = document.getElementById('love-envelope');
  const envelopeHint = document.getElementById('envelope-hint');

  const oneMoreSurpriseBtn = document.getElementById('one-more-surprise-btn');
  const replayJourneyBtn = document.getElementById('replay-journey-btn');

  const finaleModal = document.getElementById('finale-modal');
  const finaleClose = document.getElementById('finale-close');
  const finaleFireworksBtn = document.getElementById('finale-fireworks-btn');

  function pad(n) {
    return String(Math.max(0, n)).padStart(2, '0');
  }

  /**
   * Computes the target timestamp for 11 December 02:00:00 AM Asia/Karachi
   * for the current Pakistan calendar year.
   */
  function getTargetUtcMs() {
    const nowPkt = new Date(Date.now() + PKT_OFFSET_MS);
    const pktYear = nowPkt.getUTCFullYear();
    return Date.UTC(pktYear, 11, 11, 2, 0, 0) - PKT_OFFSET_MS;
  }

  function updateCountdown() {
    const nowUtc = Date.now();
    const targetUtc = getTargetUtcMs();
    const diff = targetUtc - nowUtc;

    if (diff <= 0) {
      cdDays.textContent = '00';
      cdHours.textContent = '00';
      cdMinutes.textContent = '00';
      cdSeconds.textContent = '00';
      if (cdStatus) {
        cdStatus.textContent = "It's 11 December — The Midnight Surprise Has Arrived! ✨";
      }

      if (!countdownFinished) {
        countdownFinished = true;
        if (countdownInterval) {
          clearInterval(countdownInterval);
          countdownInterval = null;
        }
        // Immediately show the birthday celebration when countdown finishes
        goToPage(2);
        if (window.VisualEffects) {
          window.VisualEffects.triggerCelebrationBurst();
        }
      }
      return true;
    }

    const totalSec = Math.floor(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    cdDays.textContent = pad(days);
    cdHours.textContent = pad(hours);
    cdMinutes.textContent = pad(mins);
    const secStr = pad(secs);
    if (cdSeconds.textContent !== secStr) {
      cdSeconds.textContent = secStr;
      cdSeconds.classList.remove('is-tick');
      void cdSeconds.offsetWidth;
      cdSeconds.classList.add('is-tick');
    }
    return false;
  }

  function goToPage(pageNum) {
    const target = Number(pageNum);
    if (!target || target < 1 || target > 5) return;

    currentPage = target;

    pages.forEach((p) => {
      const isMatch = Number(p.dataset.page) === target;
      p.classList.toggle('is-active', isMatch);
      if (isMatch) {
        p.scrollTop = 0;
      }
    });

    chapterDots.forEach((dot) => {
      dot.classList.toggle('is-active', Number(dot.dataset.goto) === target);
    });

    if (window.VisualEffects) {
      window.VisualEffects.startAmbientFireworks(target === 2 || target === 5);
      if (target === 2) {
        window.VisualEffects.launchConfetti(40);
      }
    }
  }

  function playRevealAndEnter() {
    if (window.RomanticAudio) {
      window.RomanticAudio.start();
      window.RomanticAudio.playChime();
    }

    if (!revealOverlay) {
      goToPage(2);
      return;
    }

    revealOverlay.classList.add('is-active');
    if (window.VisualEffects) {
      window.VisualEffects.burstGlowingHearts(window.innerWidth / 2, window.innerHeight / 2, 24);
    }

    window.setTimeout(() => {
      goToPage(2);
      if (window.VisualEffects) {
        window.VisualEffects.triggerCelebrationBurst();
      }
    }, 850);

    window.setTimeout(() => {
      revealOverlay.classList.remove('is-active');
    }, 1400);
  }

  function toggleCandles() {
    if (!birthdayCake || !blowCandlesBtn) return;
    candlesBlown = !candlesBlown;
    birthdayCake.classList.toggle('is-blown', candlesBlown);

    if (candlesBlown) {
      blowCandlesBtn.textContent = '✨ Wish Made! Tap to Relight Candles';
      birthdayCake.setAttribute('aria-label', 'Birthday cake with candles blown out. Tap to relight the candles.');
      if (wishBanner) {
        wishBanner.textContent = 'May every wish in your heart come true, Ayesha ❤️';
        wishBanner.classList.add('is-visible');
      }
      if (window.RomanticAudio) {
        window.RomanticAudio.playCandleBlow();
        window.setTimeout(() => window.RomanticAudio.playChime(), 350);
      }
      if (window.VisualEffects) {
        window.VisualEffects.triggerCelebrationBurst();
      }
    } else {
      blowCandlesBtn.textContent = '✨ Tap Cake or Here to Make a Wish';
      birthdayCake.setAttribute('aria-label', 'Birthday cake with lit candles. Tap to blow out the candles and make a wish.');
      if (wishBanner) {
        wishBanner.classList.remove('is-visible');
      }
    }
  }

  function toggleEnvelope() {
    if (!loveEnvelope) return;
    const isOpen = loveEnvelope.classList.toggle('is-open');
    loveEnvelope.setAttribute('aria-expanded', String(isOpen));

    if (envelopeHint) {
      envelopeHint.textContent = isOpen
        ? 'Tap the envelope anytime to fold it back'
        : 'Tap the wax-sealed envelope to open your letter';
    }

    if (isOpen) {
      if (window.RomanticAudio) {
        window.RomanticAudio.playChime();
      }
      if (window.VisualEffects) {
        window.VisualEffects.burstGlowingHearts(window.innerWidth / 2, window.innerHeight * 0.42, 16);
      }
    }
  }

  function triggerGrandFinale() {
    if (window.RomanticAudio) {
      window.RomanticAudio.start();
      window.RomanticAudio.playChime();
    }
    if (window.VisualEffects) {
      window.VisualEffects.triggerCelebrationBurst();
      window.setTimeout(() => window.VisualEffects.spawnFirework(window.innerWidth * 0.2, window.innerHeight * 0.2), 350);
      window.setTimeout(() => window.VisualEffects.spawnFirework(window.innerWidth * 0.8, window.innerHeight * 0.24), 700);
      window.setTimeout(() => window.VisualEffects.launchConfetti(90), 900);
    }
    if (finaleModal) {
      window.setTimeout(() => {
        finaleModal.hidden = false;
      }, 650);
    }
  }

  function bindEvents() {
    if (musicToggleBtn) {
      musicToggleBtn.addEventListener('click', () => {
        if (window.RomanticAudio) {
          window.RomanticAudio.toggle();
        }
      });
    }

    if (openSurpriseBtn) {
      openSurpriseBtn.addEventListener('click', playRevealAndEnter);
    }

    document.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => {
        const target = Number(el.getAttribute('data-goto'));
        goToPage(target);
      });
    });

    if (birthdayCake) {
      birthdayCake.addEventListener('click', toggleCandles);
      birthdayCake.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleCandles();
        }
      });
    }

    if (blowCandlesBtn) {
      blowCandlesBtn.addEventListener('click', toggleCandles);
    }

    if (loveEnvelope) {
      loveEnvelope.addEventListener('click', toggleEnvelope);
      loveEnvelope.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleEnvelope();
        }
      });
    }

    if (oneMoreSurpriseBtn) {
      oneMoreSurpriseBtn.addEventListener('click', triggerGrandFinale);
    }

    if (replayJourneyBtn) {
      replayJourneyBtn.addEventListener('click', () => goToPage(1));
    }

    if (finaleClose && finaleModal) {
      finaleClose.addEventListener('click', () => {
        finaleModal.hidden = true;
      });
      finaleModal.addEventListener('click', (e) => {
        if (e.target === finaleModal) finaleModal.hidden = true;
      });
    }

    if (finaleFireworksBtn && window.VisualEffects) {
      finaleFireworksBtn.addEventListener('click', () => {
        window.VisualEffects.triggerCelebrationBurst();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && finaleModal && !finaleModal.hidden) {
        finaleModal.hidden = true;
      }
    });
  }

  function init() {
    bindEvents();

    if (window.MemoriesGallery) {
      window.MemoriesGallery.init();
    }

    const alreadyFinished = updateCountdown();
    if (!alreadyFinished) {
      countdownInterval = window.setInterval(updateCountdown, 1000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
