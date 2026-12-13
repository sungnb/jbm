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

  // =========================
  // 집주인 정보 구글 스프레드시트 저장
  // =========================

  const SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbwU2KN_lvqC5cGHnHDlx09KnAUHm4GMfkjxJ2ztruonZiqtf2XufRpj8W6W1C-JUcPS/exec";

  document.getElementById("addForm").addEventListener(
    "submit",
    async function (event) {
      event.preventDefault();

      const submitButton = this.querySelector(
        'button[type="submit"]'
      );

      submitButton.disabled = true;
      submitButton.textContent = "저장 중...";

      try {
        const photoFile = ownerPhoto.files[0];

        let photoData = "";

        if (photoFile) {
          photoData = await new Promise(function (resolve, reject) {
            const reader = new FileReader();

            reader.onload = function () {
              resolve(reader.result);
            };

            reader.onerror = reject;

            reader.readAsDataURL(photoFile);
          });
        }

        const data = {
          action: "saveOwner",
          day: document.getElementById("ownerDay").value,
          number: document.getElementById("ownerNumber").value,
          ownerInfo: document.getElementById("ownerInfo").value,
          visitDate: visitDate.value,
          photo: photoData,
          address: document.getElementById("ownerAddress").value,
          content: document.getElementById("visitContent").value,
          phone: document.getElementById("ownerPhone").value,
          memo: document.getElementById("ownerMemo").value
        };

       const response = await fetch(SCRIPT_URL, {
  method: "POST",
  headers: {
    "Content-Type": "text/plain;charset=utf-8"
  },
  body: JSON.stringify(data)
});

const result = await response.json();

        if (!result.success) {
  throw new Error(
    typeof result.message === "string"
      ? result.message
      : JSON.stringify(result)
  );
}

       alert(result.message || "집주인 정보가 저장되었습니다.");
this.reset();

        photoPreview.textContent =
          "사진을 선택하면 여기에 표시됩니다.";

        setToday();

        document.getElementById("ownerInfo").value = "";

      } catch (error) {
        console.error("저장 오류:", error);

        alert(
          "저장에 실패했습니다.\n\n" +
          "오류 내용: " + error.message
        );

      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "저장하기";
      }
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
