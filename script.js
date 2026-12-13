
document.addEventListener("DOMContentLoaded", function () {

  const pages = document.querySelectorAll(".page");
  const navButtons = document.querySelectorAll(".nav-button");

  // 화면 전환
  function showPage(pageId) {
    pages.forEach(function (page) {
      page.classList.toggle("hidden", page.id !== pageId);
    });

    navButtons.forEach(function (button) {
      button.classList.toggle(
        "active",
        button.dataset.page === pageId
      );
    });

    document.querySelector(".main-content").scrollTop = 0;
  }

  navButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      showPage(button.dataset.page);
    });
  });

  // 최근 방문날짜 기본값: 오늘
  const visitDate = document.getElementById("visitDate");

  function setToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    visitDate.value = `${year}-${month}-${day}`;
  }

  setToday();

  // 집주인 정보: 성별 + 연령 연결
  function updateOwnerInfo() {
    const gender = document.getElementById("ownerGender").value;
    const age = document.getElementById("ownerAge").value;

    document.getElementById("ownerInfo").value =
      [gender, age].filter(Boolean).join(" ");
  }

  document.getElementById("ownerGender").addEventListener(
    "change",
    updateOwnerInfo
  );

  document.getElementById("ownerAge").addEventListener(
    "change",
    updateOwnerInfo
  );

  // 사진 미리보기
  const ownerPhoto = document.getElementById("ownerPhoto");
  const photoPreview = document.getElementById("photoPreview");

  ownerPhoto.addEventListener("change", function () {
    const file = ownerPhoto.files[0];

    if (!file) {
      photoPreview.textContent =
        "사진을 선택하면 여기에 표시됩니다.";
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("이미지 파일을 선택해 주세요.");
      ownerPhoto.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = function (event) {
      photoPreview.innerHTML = "";

      const image = document.createElement("img");
      image.src = event.target.result;

      photoPreview.appendChild(image);
    };

    reader.readAsDataURL(file);
  });

  // 등록 버튼
  document.getElementById("addForm").addEventListener(
    "submit",
    function (event) {
      event.preventDefault();

      alert(
        "입력 화면이 완성되었습니다.\n\n" +
        "다음 단계에서 구글 스프레드시트 저장 기능을 연결하겠습니다."
      );
    }
  );

   // 설정 기능
  const settingButton = document.getElementById("settingButton");
  const settingsPanel = document.getElementById("settingsPanel");
  const lightTheme = document.getElementById("lightTheme");
  const darkTheme = document.getElementById("darkTheme");
  const fontMinus = document.getElementById("fontMinus");
  const fontPlus = document.getElementById("fontPlus");
  const fontSizeDisplay = document.getElementById("fontSizeDisplay");

  let fontSize = Number(localStorage.getItem("revisitFontSize")) || 100;

  // 설정 창 열기 / 닫기
  settingButton.addEventListener("click", function () {
    settingsPanel.classList.toggle("show");
  });

  // 화면 테마 적용
  function setTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");

    lightTheme.classList.toggle("active", theme === "light");
    darkTheme.classList.toggle("active", theme === "dark");

    localStorage.setItem("revisitTheme", theme);
  }

  lightTheme.addEventListener("click", function () {
    setTheme("light");
  });

  darkTheme.addEventListener("click", function () {
    setTheme("dark");
  });

  // 글자 크기 적용
  function updateFontSize() {
    fontSizeDisplay.textContent = fontSize + "%";
    document.body.style.zoom = fontSize + "%";

    localStorage.setItem("revisitFontSize", fontSize);
  }

  fontMinus.addEventListener("click", function () {
    if (fontSize > 80) {
      fontSize -= 10;
      updateFontSize();
    }
  });

  fontPlus.addEventListener("click", function () {
    if (fontSize < 150) {
      fontSize += 10;
      updateFontSize();
    }
  });

  // 저장된 설정 불러오기
  setTheme(localStorage.getItem("revisitTheme") || "light");
  updateFontSize();

  // 처음 화면
  showPage("pageRevisit");

});
