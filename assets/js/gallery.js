document.addEventListener("DOMContentLoaded", () => {
  const gallery = document.querySelector(".gallery__slider");
  const track = gallery?.querySelector(".gallery__track");
  const thumbnails = document.getElementById("galleryThumbnails");

  if (!gallery || !track || !thumbnails) return;

  const prevButton = gallery.querySelector(".gallery__nav--prev");
  const nextButton = gallery.querySelector(".gallery__nav--next");
  const imageFiles = Array.isArray(window.WEDDING_GALLERY_IMAGES)
    ? window.WEDDING_GALLERY_IMAGES
    : [];

  if (imageFiles.length === 0) {
    track.innerHTML = '<p class="gallery__empty">등록된 사진이 없습니다.</p>';
    thumbnails.hidden = true;
    console.error("갤러리 이미지 목록을 불러오지 못했습니다.");
    return;
  }

  // 이미지 목록은 GitHub Actions가 폴더를 검색해 자동 생성한다.
  const originalSlides = imageFiles.map((file, index) => {
    const slide = document.createElement("div");
    const image = document.createElement("img");

    slide.className = "gallery__slide";
    image.src = file;
    image.alt = `웨딩사진 ${index + 1}`;
    image.loading = index === 0 ? "eager" : "lazy";
    image.decoding = "async";
    image.draggable = false;

    slide.appendChild(image);
    return slide;
  });

  const total = originalSlides.length;
  track.replaceChildren(...originalSlides);

  thumbnails.innerHTML = "";

  const baseThumbnailButtons = originalSlides.map((slide, index) => {
    const button = document.createElement("button");
    const image = document.createElement("img");
    const source = slide.querySelector("img");

    button.type = "button";
    button.className = "gallery__thumbnail";
    button.dataset.index = String(index);
    button.setAttribute("aria-label", `${index + 1}번째 사진 보기`);

    image.src = source.src;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.draggable = false;

    button.appendChild(image);
    return button;
  });

  // 썸네일 레일을 반복 구성해 마지막 → 첫 번째 이동도 자연스럽게 만든다.
  const thumbnailCopies = 5;
  for (let copy = 0; copy < thumbnailCopies; copy += 1) {
    baseThumbnailButtons.forEach((button) => {
      thumbnails.appendChild(copy === 0 ? button : button.cloneNode(true));
    });
  }

  const thumbnailButtons = Array.from(
    thumbnails.querySelectorAll(".gallery__thumbnail"),
  );

  // 앞뒤 복제 슬라이드로 메인 이미지 무한 루프 구성
  const firstClone = originalSlides[0].cloneNode(true);
  const lastClone = originalSlides[total - 1].cloneNode(true);

  firstClone.classList.add("gallery__slide--clone");
  lastClone.classList.add("gallery__slide--clone");
  firstClone.setAttribute("aria-hidden", "true");
  lastClone.setAttribute("aria-hidden", "true");

  track.insertBefore(lastClone, originalSlides[0]);
  track.appendChild(firstClone);

  firstClone.querySelector("img")?.addEventListener("click", () => {
    originalSlides[0].querySelector("img")?.click();
  });

  lastClone.querySelector("img")?.addEventListener("click", () => {
    originalSlides[total - 1].querySelector("img")?.click();
  });

  let current = 1;
  let thumbnailPosition = total * 2;
  let autoSlide = null;
  let isAnimating = false;
  let touchStartX = 0;
  let touchStartY = 0;
  let validTouchStart = false;

  function setPosition(animate = true) {
    track.style.transition = animate ? "transform 0.45s ease" : "none";
    track.style.transform = `translate3d(-${current * 100}%, 0, 0)`;
  }

  function getRealIndex() {
    return (current - 1 + total) % total;
  }

  function centerThumbnail(button, behavior = "smooth") {
    if (!button) return;

    const buttonRect = button.getBoundingClientRect();
    const containerRect = thumbnails.getBoundingClientRect();
    const buttonCenter =
      buttonRect.left -
      containerRect.left +
      thumbnails.scrollLeft +
      buttonRect.width / 2;

    thumbnails.scrollTo({
      left: Math.max(0, buttonCenter - thumbnails.clientWidth / 2),
      behavior,
    });
  }

  function updateThumbnails(behavior = "smooth") {
    let rebased = false;

    if (thumbnailPosition < total || thumbnailPosition >= total * 4) {
      thumbnailPosition = total * 2 + getRealIndex();
      rebased = true;
    }

    const activeButton = thumbnailButtons[thumbnailPosition];

    thumbnailButtons.forEach((button) => {
      const active = button === activeButton;
      button.classList.toggle("active", active);

      if (active) {
        button.setAttribute("aria-current", "true");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    centerThumbnail(activeButton, rebased ? "auto" : behavior);
  }

  function goTo(index) {
    if (isAnimating) return;

    current = index;
    isAnimating = true;
    setPosition(true);
    updateThumbnails("smooth");
  }

  function nextSlide() {
    if (isAnimating) return;
    thumbnailPosition += 1;
    goTo(current + 1);
  }

  function prevSlide() {
    if (isAnimating) return;
    thumbnailPosition -= 1;
    goTo(current - 1);
  }

  thumbnails.addEventListener("click", (event) => {
    const button = event.target.closest(".gallery__thumbnail");
    if (!button || !thumbnails.contains(button) || isAnimating) return;

    const index = Number(button.dataset.index);
    if (!Number.isInteger(index) || index < 0 || index >= total) return;

    stopAuto();
    thumbnailPosition = total * 2 + index;
    goTo(index + 1);
    restartAuto();
  });

  track.addEventListener("transitionend", (event) => {
    if (event.target !== track || event.propertyName !== "transform") return;

    if (current === total + 1) {
      current = 1;
      setPosition(false);
      track.offsetHeight;
    } else if (current === 0) {
      current = total;
      setPosition(false);
      track.offsetHeight;
    }

    isAnimating = false;
    // 스크롤 중인 썸네일을 다시 auto로 이동시키지 않도록 선택 상태만 동기화한다.
    const activeButton = thumbnailButtons[thumbnailPosition];
    thumbnailButtons.forEach((button) => {
      const active = button === activeButton;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  });

  nextButton?.addEventListener("click", (event) => {
    event.preventDefault();
    stopAuto();
    nextSlide();
    restartAuto();
  });

  prevButton?.addEventListener("click", (event) => {
    event.preventDefault();
    stopAuto();
    prevSlide();
    restartAuto();
  });

  function startAuto() {
    stopAuto();
    autoSlide = window.setInterval(() => {
      if (!isAnimating) nextSlide();
    }, 4000);
  }

  function stopAuto() {
    if (autoSlide !== null) {
      window.clearInterval(autoSlide);
      autoSlide = null;
    }
  }

  function restartAuto() {
    startAuto();
  }

  track.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1) {
        validTouchStart = false;
        return;
      }
      validTouchStart = true;
      touchStartX = event.changedTouches[0].clientX;
      touchStartY = event.changedTouches[0].clientY;
      stopAuto();
    },
    { passive: true },
  );

  track.addEventListener(
    "touchend",
    (event) => {
      if (!validTouchStart || event.changedTouches.length !== 1) {
        validTouchStart = false;
        restartAuto();
        return;
      }

      validTouchStart = false;
      const dx = touchStartX - event.changedTouches[0].clientX;
      const dy = touchStartY - event.changedTouches[0].clientY;

      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) nextSlide();
        else prevSlide();
      }

      restartAuto();
    },
    { passive: true },
  );

  gallery.addEventListener("mouseenter", stopAuto);
  gallery.addEventListener("mouseleave", startAuto);

  setPosition(false);
  updateThumbnails("auto");
  startAuto();
});
