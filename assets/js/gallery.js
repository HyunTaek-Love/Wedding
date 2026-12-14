document.addEventListener("DOMContentLoaded", () => {
  const gallery = document.querySelector(".gallery__slider");
  const thumbnails = document.getElementById("galleryThumbnails");

  if (!gallery || !thumbnails) return;

  const track = gallery.querySelector(".gallery__track");
  const prevButton = gallery.querySelector(".gallery__nav--prev");
  const nextButton = gallery.querySelector(".gallery__nav--next");

  if (!track) return;

  const originalSlides = Array.from(track.querySelectorAll(".gallery__slide"));

  const total = originalSlides.length;

  if (total < 2) return;

  // 썸네일은 원본 23장을 각각 한 번씩만 표시
  thumbnails.innerHTML = "";

  const baseThumbnailButtons = originalSlides
    .map((slide, index) => {
      const originalImage = slide.querySelector("img");
      if (!originalImage) return null;

      const imageSrc =
        originalImage.getAttribute("src") ||
        originalImage.currentSrc ||
        originalImage.src;

      const button = document.createElement("button");
      const image = document.createElement("img");

      button.type = "button";
      button.className = "gallery__thumbnail";
      button.dataset.index = String(index);
      button.setAttribute("aria-label", `${index + 1}번째 사진 보기`);

      image.setAttribute("src", imageSrc);
      image.alt = "";
      image.loading = "eager";
      image.decoding = "async";
      image.draggable = false;

      image.addEventListener("error", () => {
        button.classList.add("gallery__thumbnail--error");
        console.warn("갤러리 썸네일 이미지 로딩 실패:", imageSrc);
      });

      button.appendChild(image);
      return button;
    })
    .filter(Boolean);

  if (baseThumbnailButtons.length !== total) {
    console.warn("갤러리 원본 이미지와 썸네일 개수가 일치하지 않습니다.");
    return;
  }

  // 유효한 23개 썸네일을 3회 이어 붙여 23 → 01 경계에서도 다음 01이 바로 보이게 함.
  // 모두 원본 버튼의 복제이므로 gallery24/25 같은 존재하지 않는 이미지 경로는 생성되지 않음.
  const thumbnailCopies = 3;
  for (let copy = 0; copy < thumbnailCopies; copy += 1) {
    baseThumbnailButtons.forEach((button) => {
      thumbnails.appendChild(copy === 0 ? button : button.cloneNode(true));
    });
  }

  const thumbnailButtons = Array.from(
    thumbnails.querySelectorAll(".gallery__thumbnail"),
  );

  // 썸네일 목록 클릭은 이벤트 위임으로 처리해 복제 묶음에도 적용
  thumbnails.addEventListener("click", (event) => {
    const button = event.target.closest(".gallery__thumbnail");
    if (!button || !thumbnails.contains(button)) return;

    const index = Number(button.dataset.index);
    if (!Number.isInteger(index)) return;

    stopAuto();
    thumbnailPosition = total + index;
    goTo(index + 1);
    restartAuto();
  });

  // 무한 루프를 위한 앞/뒤 복제 슬라이드
  const firstClone = originalSlides[0].cloneNode(true);
  const lastClone = originalSlides[total - 1].cloneNode(true);

  firstClone.classList.add("gallery__slide--clone");
  lastClone.classList.add("gallery__slide--clone");

  firstClone.setAttribute("aria-hidden", "true");
  lastClone.setAttribute("aria-hidden", "true");

  track.insertBefore(lastClone, originalSlides[0]);
  track.appendChild(firstClone);

  // 복제 슬라이드 이미지 클릭 시 원본 이미지 확대
  firstClone.querySelector("img")?.addEventListener("click", () => {
    originalSlides[0].querySelector("img")?.click();
  });

  lastClone.querySelector("img")?.addEventListener("click", () => {
    originalSlides[total - 1].querySelector("img")?.click();
  });

  let current = 1;
  // 중앙 반복 묶음에서 시작해 양방향으로 순환
  let thumbnailPosition = total;
  let autoSlide = null;
  let isAnimating = false;
  let touchStartX = 0;
  let touchStartY = 0;

  const transitionValue = "transform 0.45s ease";

  function setPosition(animate = true) {
    track.style.transition = animate ? transitionValue : "none";

    track.style.transform = `translate3d(-${current * 100}%, 0, 0)`;
  }

  function getRealIndex() {
    return (current - 1 + total) % total;
  }

  // 현재 선택된 썸네일을 가로 스크롤 영역 중앙에 배치
  function centerThumbnail(button, behavior = "smooth") {
    if (!button) return;

    const buttonRect = button.getBoundingClientRect();
    const containerRect = thumbnails.getBoundingClientRect();

    const buttonCenter =
      buttonRect.left -
      containerRect.left +
      thumbnails.scrollLeft +
      buttonRect.width / 2;

    const targetLeft = buttonCenter - thumbnails.clientWidth / 2;

    thumbnails.scrollTo({
      left: Math.max(0, targetLeft),
      behavior,
    });
  }

  function updateThumbnails(behavior = "smooth") {
    // 중앙 묶음 밖으로 벗어나면 동일한 이미지가 중앙에 오도록 조용히 재배치
    let rebased = false;
    if (thumbnailPosition < total || thumbnailPosition >= total * 2) {
      thumbnailPosition = total + getRealIndex();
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

    // 끝에서 처음(또는 처음에서 끝)으로 순환할 때 썸네일 바가 휘리릭 이동하지 않도록 즉시 정렬
    const isLoopBoundary = index === total + 1 || index === 0;
    updateThumbnails(isLoopBoundary ? "auto" : "smooth");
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

  // 복제 슬라이드에 도착하면 원본 위치로 이동
  track.addEventListener("transitionend", (event) => {
    if (event.target !== track || event.propertyName !== "transform") {
      return;
    }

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
    updateThumbnails("auto");
  });

  // 다음 버튼
  nextButton?.addEventListener("click", (event) => {
    event.preventDefault();

    stopAuto();
    nextSlide();
    restartAuto();
  });

  // 이전 버튼
  prevButton?.addEventListener("click", (event) => {
    event.preventDefault();

    stopAuto();
    prevSlide();
    restartAuto();
  });

  // 자동 슬라이드
  function startAuto() {
    stopAuto();

    autoSlide = setInterval(() => {
      if (!isAnimating) {
        nextSlide();
      }
    }, 4000);
  }

  function stopAuto() {
    if (autoSlide !== null) {
      clearInterval(autoSlide);
      autoSlide = null;
    }
  }

  function restartAuto() {
    startAuto();
  }

  // 모바일 터치 스와이프
  track.addEventListener(
    "touchstart",
    (event) => {
      touchStartX = event.changedTouches[0].clientX;
      touchStartY = event.changedTouches[0].clientY;

      stopAuto();
    },
    { passive: true },
  );

  track.addEventListener(
    "touchend",
    (event) => {
      const dx = touchStartX - event.changedTouches[0].clientX;

      const dy = touchStartY - event.changedTouches[0].clientY;

      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) {
          nextSlide();
        } else {
          prevSlide();
        }
      }

      restartAuto();
    },
    { passive: true },
  );

  // 마우스를 올리면 자동 슬라이드 정지
  gallery.addEventListener("mouseenter", stopAuto);
  gallery.addEventListener("mouseleave", startAuto);

  // 첫 번째 원본 슬라이드에서 시작
  setPosition(false);
  updateThumbnails();
  startAuto();
});
