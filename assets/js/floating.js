/* ==========================================================
   FLOATING
========================================================== */

const musicButton = document.getElementById("musicButton");
const topButton = document.getElementById("topButton");
const bgm = document.getElementById("bgm");

let playing = false;

/* ==========================================================
   MUSIC
========================================================== */

function updateMusicButton() {
  if (!musicButton || !bgm) return;

  const isPlaying = !bgm.paused;

  musicButton.classList.toggle("is-playing", isPlaying);
  musicButton.setAttribute(
    "aria-label",
    isPlaying ? "배경음악 정지" : "배경음악 재생",
  );

  playing = isPlaying;
}

async function playMusic() {
  if (!bgm) return;

  try {
    await bgm.play();
    updateMusicButton();
  } catch (e) {
    updateMusicButton();
    console.log("Autoplay blocked.");
  }
}

function pauseMusic() {
  if (!bgm) return;

  bgm.pause();
  updateMusicButton();
}

musicButton?.addEventListener("click", () => {
  if (bgm && !bgm.paused) {
    pauseMusic();
  } else {
    playMusic();
  }
});

/* 실제 오디오 상태와 파형 동기화 */
bgm?.addEventListener("play", updateMusicButton);
bgm?.addEventListener("pause", updateMusicButton);
bgm?.addEventListener("ended", updateMusicButton);

/* ==========================================================
   STOP MUSIC WHEN THE PAGE IS NO LONGER IN THE FOREGROUND
========================================================== */

// 홈 버튼, 앱 전환, 다른 탭 이동 등으로 페이지가 숨겨지면 음악 정지
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pauseMusic();
  }
});

// 외부 지도 앱 실행 등으로 브라우저가 포커스를 잃는 상황도 처리
window.addEventListener("blur", pauseMusic);

// 페이지 이탈/브라우저 내비게이션 직전에도 정지
window.addEventListener("pagehide", pauseMusic);

/* ==========================================================
   FIRST USER INTERACTION
========================================================== */

function firstInteraction() {
  if (bgm?.paused) {
    playMusic();
  }

  document.removeEventListener("click", firstInteraction);
  document.removeEventListener("touchstart", firstInteraction);
}

document.addEventListener("click", firstInteraction);
document.addEventListener("touchstart", firstInteraction);

/* ==========================================================
   TOP BUTTON
========================================================== */

topButton?.addEventListener("click", () => {
  window.scrollTo({
    top: 0,

    behavior: "smooth",
  });
});

/* ==========================================================
   SHOW / HIDE
========================================================== */

window.addEventListener("scroll", () => {
  if (window.scrollY > 300) {
    topButton.style.opacity = "1";

    topButton.style.pointerEvents = "auto";
  } else {
    topButton.style.opacity = "0";

    topButton.style.pointerEvents = "none";
  }
});
