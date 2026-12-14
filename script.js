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

      if (button.dataset.page === "pageRevisit") {
        loadOwnerList();
      }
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

  // =========================
  // 집주인 목록 불러오기
  // =========================

  const ownerList = document.getElementById("ownerList");

  function loadOwnerList() {
    ownerList.textContent = "집주인 목록을 불러오는 중입니다.";

    const callbackName =
      "revisitListCallback_" + Date.now();

    const script = document.createElement("script");

    window[callbackName] = function (result) {
      delete window[callbackName];
      script.remove();

      if (!result.success) {
        ownerList.textContent =
          result.message || "목록을 불러오지 못했습니다.";
        return;
      }

      renderOwnerList(result.records || []);
    };

    script.onerror = function () {
      delete window[callbackName];
      script.remove();

      ownerList.textContent =
        "목록을 불러오지 못했습니다. 연결을 확인해 주세요.";
    };

    script.src =
      SCRIPT_URL +
      "?action=list&callback=" +
      callbackName;

    document.body.appendChild(script);
  }

   // =========================
  // 구글 드라이브 사진 주소 변환
  // =========================

 function getDriveImageUrl(url) {
  if (!url) return "";

  const match = String(url).match(/\/d\/([^/]+)/);

  if (!match) return url;

  return "https://drive.google.com/thumbnail?id=" +
    match[1] + "&sz=w600";
}


// =========================
// 사진 전체 화면 및 확대 기능
// =========================

function openPhotoViewer(imageUrl) {

  const overlay = document.createElement("div");

  overlay.style.position = "fixed";
  overlay.style.top = "0";
  overlay.style.left = "0";
  overlay.style.width = "100vw";
  overlay.style.height = "100vh";
  overlay.style.background = "#000";
  overlay.style.zIndex = "99999";
  overlay.style.display = "flex";
  overlay.style.alignItems = "center";
  overlay.style.justifyContent = "center";
  overlay.style.overflow = "hidden";
  overlay.style.touchAction = "none";

  // 닫기 버튼
  const closeButton = document.createElement("button");

  closeButton.textContent = "×";
  closeButton.style.position = "absolute";
  closeButton.style.top = "15px";
  closeButton.style.right = "20px";
  closeButton.style.width = "45px";
  closeButton.style.height = "45px";
  closeButton.style.fontSize = "36px";
  closeButton.style.color = "#fff";
  closeButton.style.background = "transparent";
  closeButton.style.border = "none";
  closeButton.style.zIndex = "2";

  // 전체 화면 사진
  const image = document.createElement("img");

  image.src = imageUrl;
  image.alt = "집주인 사진";

  image.style.maxWidth = "100vw";
  image.style.maxHeight = "100vh";
  image.style.width = "auto";
  image.style.height = "auto";
  image.style.objectFit = "contain";
  image.style.transformOrigin = "center center";
  image.style.touchAction = "none";
  image.style.userSelect = "none";
  image.style.webkitUserSelect = "none";
  image.style.position = "absolute";

  let scale = 1;
  let moveX = 0;
  let moveY = 0;

  const pointers = new Map();

  let startDistance = 0;
  let startScale = 1;
  let lastX = 0;
  let lastY = 0;

  function updateImage() {
    image.style.transform =
      `translate(${moveX}px, ${moveY}px) scale(${scale})`;
  }

  function getDistance(a, b) {
    return Math.hypot(
      a.x - b.x,
      a.y - b.y
    );
  }

  image.addEventListener("pointerdown", function (event) {

    image.setPointerCapture(event.pointerId);

    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    if (pointers.size === 1) {
      lastX = event.clientX;
      lastY = event.clientY;
    }

    if (pointers.size === 2) {
      const points = Array.from(pointers.values());

      startDistance = getDistance(
        points[0],
        points[1]
      );

      startScale = scale;
    }
  });

  image.addEventListener("pointermove", function (event) {

    if (!pointers.has(event.pointerId)) return;

    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    if (pointers.size === 1 && scale > 1) {

      moveX += event.clientX - lastX;
      moveY += event.clientY - lastY;

      lastX = event.clientX;
      lastY = event.clientY;

      updateImage();
    }

    if (pointers.size === 2) {

      const points = Array.from(pointers.values());

      const distance = getDistance(
        points[0],
        points[1]
      );

      scale = Math.min(
        5,
        Math.max(
          1,
          startScale * distance / startDistance
        )
      );

      updateImage();
    }
  });

  function endPointer(event) {
    pointers.delete(event.pointerId);

    if (pointers.size === 1) {
      const point = Array.from(pointers.values())[0];

      lastX = point.x;
      lastY = point.y;
    }
  }

  image.addEventListener("pointerup", endPointer);
  image.addEventListener("pointercancel", endPointer);

  // 닫기
  function closeViewer() {
    overlay.remove();
    document.body.style.overflow = "";
  }

  closeButton.addEventListener("click", closeViewer);

  overlay.addEventListener("click", function (event) {
    if (event.target === overlay) {
      closeViewer();
    }
  });

  overlay.appendChild(image);
  overlay.appendChild(closeButton);

  document.body.appendChild(overlay);

  document.body.style.overflow = "hidden";
}


  // =========================
  // 날짜 형식 변환
  // =========================

  function convertDateForInput(value) {
    if (!value) return "";

    const match = String(value).match(
      /^(\d{4})[.년/-]\s*(\d{1,2})[.월/-]\s*(\d{1,2})/
    );

    if (match) {
      return (
        match[1] + "-" +
        String(match[2]).padStart(2, "0") + "-" +
        String(match[3]).padStart(2, "0")
      );
    }

    return "";
  }

  // =========================
  // 집주인 목록 표시
  // =========================

  function renderOwnerList(records) {
    ownerList.innerHTML = "";

    if (records.length === 0) {
      ownerList.textContent =
        "등록된 집주인이 없습니다.";
      return;
    }

    records.forEach(function (itemData) {

      // 실제 스프레드시트 행 번호와 데이터
      const rowNumber = itemData.rowNumber;
      const record = itemData.values;

      const item = document.createElement("div");
      item.className = "owner-list-item";

      // 왼쪽 원형 사진
      const photo = document.createElement("img");
      photo.className = "owner-list-photo";
      photo.alt = "집주인 사진";

     if (record[4]) {
  photo.src = getDriveImageUrl(record[4]);
} else {
  photo.classList.add("no-photo");
}

      photo.onerror = function () {
        photo.removeAttribute("src");
        photo.classList.add("no-photo");
      };

      // 오른쪽 정보 영역
      const info = document.createElement("div");
      info.className = "owner-list-info";

      const top = document.createElement("div");
      top.className = "owner-list-top";

// 첫째 줄: 최근 방문날짜 + 요일 표시
const date = document.createElement("div");
date.className = "owner-list-date";

const dateMatch = String(record[3] || "").match(
  /^(\d{4})[.년/-]\s*(\d{1,2})[.월/-]\s*(\d{1,2})/
);

if (dateMatch) {
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);

  const visitDay = new Date(year, month - 1, day);
  const weekDays = ["일", "월", "화", "수", "목", "금", "토"];

  date.textContent =
    year + ". " +
    String(month).padStart(2, "0") + ". " +
    String(day).padStart(2, "0") +
    " (" + weekDays[visitDay.getDay()] + ")";
} else {
  date.textContent = record[3] || "";
}

// 둘째 줄: 요일 (클릭 기능 없음)
const title = document.createElement("div");
title.className = "owner-list-title";
title.textContent = record[0];

top.appendChild(date);
top.appendChild(title);

// 셋째 줄: 구역번호 및 I열 링크
const region = document.createElement("div");
region.className = "owner-list-region";

// 같은 행의 I열 링크 사용
const regionLinkUrl =
  itemData.linkUrl ||
  record[8] ||
  "";

if (
  /^https?:\/\//i.test(
    String(regionLinkUrl).trim()
  )
) {
  const regionLink = document.createElement("a");

  regionLink.href = String(regionLinkUrl).trim();
  regionLink.target = "_blank";
  regionLink.rel = "noopener noreferrer";
  regionLink.textContent = record[1] + "구역";

  region.appendChild(regionLink);

} else {
  region.textContent = record[1] + "구역";
}

// 넷째 줄: 집주인 정보
const summary = document.createElement("div");
summary.className = "owner-list-summary";
summary.textContent = record[2];

info.appendChild(top);
info.appendChild(region);
info.appendChild(summary);
// 목록 아래 기능 버튼
const actions = document.createElement("div");
actions.className = "owner-list-actions";

// 상세 보기 버튼
const viewButton = document.createElement("button");
viewButton.type = "button";
viewButton.textContent = "🔍";
viewButton.title = "상세 보기";
viewButton.setAttribute("aria-label", "상세 보기");
viewButton.className = "owner-action-button";

viewButton.addEventListener("click", function () {
  detail.hidden = false;
  renderOwnerDetail(detail, record, rowNumber);
});

actions.appendChild(viewButton);

// 주소 버튼: 네이버 지도
const addressButton = document.createElement("a");
addressButton.textContent = "📍";
addressButton.title = "주소";
addressButton.setAttribute("aria-label", "주소");
addressButton.className = "owner-action-button";

if (record[5]) {
  addressButton.href =
    "https://map.naver.com/p/search/" +
    encodeURIComponent(record[5]);

  addressButton.target = "_blank";
  addressButton.rel = "noopener noreferrer";
} else {
  addressButton.removeAttribute("href");
  addressButton.setAttribute("aria-disabled", "true");
}

actions.appendChild(addressButton);

// 전화 버튼
const phoneButton = document.createElement("a");
phoneButton.textContent = "📞";
phoneButton.title = "전화";
phoneButton.setAttribute("aria-label", "전화");
phoneButton.className = "owner-action-button";

if (record[6]) {
  phoneButton.href =
    "tel:" + record[6].replace(/[^0-9+]/g, "");
} else {
  phoneButton.removeAttribute("href");
  phoneButton.setAttribute("aria-disabled", "true");
}

actions.appendChild(phoneButton);
      
// 삭제 버튼
const deleteButton = document.createElement("button");
deleteButton.type = "button";
deleteButton.textContent = "🗑️";
deleteButton.title = "삭제";
deleteButton.setAttribute("aria-label", "삭제");
deleteButton.className =
  "owner-action-button owner-delete-button";

deleteButton.addEventListener("click", async function () {
  if (!confirm("이 집주인 정보를 삭제하시겠습니까?")) {
    return;
  }

  deleteButton.disabled = true;
 deleteButton.textContent = "⏳";

  try {
    const response = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({
        action: "deleteOwner",
        rowNumber: rowNumber
      })
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(
        result.message || "삭제에 실패했습니다."
      );
    }

    alert(result.message || "삭제되었습니다.");
    loadOwnerList();

  } catch (error) {
    alert("삭제에 실패했습니다.\n\n" + error.message);

    deleteButton.disabled = false;
    deleteButton.textContent = "🗑️";
  }
});

actions.appendChild(deleteButton);

// 상세 정보
const detail = document.createElement("div");
detail.className = "owner-detail";
detail.hidden = true;

      photo.addEventListener("click", function () {

  if (!photo.src || photo.classList.contains("no-photo")) {
    return;
  }

  openPhotoViewer(photo.src);

});

     item.appendChild(photo);
item.appendChild(info);
item.appendChild(actions);
item.appendChild(detail);

ownerList.appendChild(item);

renderOwnerDetail(detail, record, rowNumber);
    });
  }


  // =========================
  // 상세 정보 표시
  // =========================

  function renderOwnerDetail(container, record, rowNumber) {

    container.innerHTML = "";

    const labels = [
      "요일",
      "구역번호",
      "집주인 정보",
      "최근 방문날짜",
      "주소",
      "전화번호",
      "비고"
    ];

    const values = [
      record[0],
      record[1],
      record[2],
      record[3],
      record[5],
      record[6],
      record[7]
    ];

    // 집주인 사진
    if (record[4]) {
      const image = document.createElement("img");
      image.src = getDriveImageUrl(record[4]);
      image.alt = "집주인 사진";
      image.className = "owner-detail-photo";
      container.appendChild(image);
    }

    // 기본 정보 표시
    labels.forEach(function (label, index) {

      const line = document.createElement("div");
      line.className = "owner-detail-line";

      const name = document.createElement("strong");
      name.textContent = label + " : ";

      let value;

      if (index === 4 && values[index]) {

        // 주소를 네이버 지도로 연결
        value = document.createElement("a");
        value.textContent = values[index];
        value.href =
          "https://map.naver.com/p/search/" +
          encodeURIComponent(values[index]);
        value.target = "_blank";
        value.rel = "noopener noreferrer";

      } else if (index === 5 && values[index]) {

        // 전화번호를 전화 걸기로 연결
        value = document.createElement("a");
        value.textContent = values[index];
        value.href =
          "tel:" + values[index].replace(/[^0-9+]/g, "");

      } else {

        value = document.createElement("span");
        value.textContent = values[index] || "";
      }

      line.appendChild(name);
      line.appendChild(value);
      container.appendChild(line);
    });

    // =========================
    // 방문 기록 목록
    // J열(record[9])부터 마지막 열까지
    // =========================

    const visitTitle = document.createElement("h3");
    visitTitle.textContent = "재방문 기록";
    visitTitle.className = "owner-visit-title";

    container.appendChild(visitTitle);

    let visitCount = 0;

    for (let i = 9; i < record.length; i++) {

      const visitValue = String(record[i] || "").trim();

      if (!visitValue) continue;

      visitCount++;

      const parts = visitValue.split("\n");

      const visitDate = parts.shift().trim();
      const visitContent = parts.join("\n").trim();

      const visitBox = document.createElement("div");
      visitBox.className = "owner-visit-item";

      // 방문 기록 요약 버튼
      const summaryButton = document.createElement("button");
      summaryButton.type = "button";
      summaryButton.className = "owner-visit-summary";

      summaryButton.textContent =
        visitDate + "  " +
        (visitContent.length > 30
          ? visitContent.substring(0, 30) + "..."
          : visitContent);

      // 전체 방문 내용
      const contentBox = document.createElement("div");
      contentBox.className = "owner-visit-content";
      contentBox.hidden = true;

      const dateLine = document.createElement("div");
      dateLine.className = "owner-visit-date";
      dateLine.textContent = "방문날짜 : " + visitDate;

      const contentLine = document.createElement("div");
      contentLine.className = "owner-visit-text";
      contentLine.textContent = visitContent;

      contentBox.appendChild(dateLine);
      contentBox.appendChild(contentLine);

      // 요약을 누르면 전체 내용 펼치기
      summaryButton.addEventListener("click", function () {
        contentBox.hidden = !contentBox.hidden;
      });

      visitBox.appendChild(summaryButton);
      visitBox.appendChild(contentBox);

      container.appendChild(visitBox);
    }

    // 방문 기록이 없는 경우
    if (visitCount === 0) {

      const emptyMessage = document.createElement("div");
      emptyMessage.className = "owner-visit-empty";
      emptyMessage.textContent = "아직 재방문 기록이 없습니다.";

      container.appendChild(emptyMessage);
    }

    // 집주인 기본 정보 수정 버튼
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "수정";
    editButton.className = "owner-edit-button";

    container.appendChild(editButton);

    editButton.addEventListener("click", function () {
      renderOwnerEdit(container, record, rowNumber);
    });
  }

  // =========================
  // 집주인 정보 수정 화면
  // =========================

function renderOwnerEdit(container, record, rowNumber) {

  container.innerHTML = "";

  // =========================
  // 수정 화면 제목
  // =========================

  const editTitle = document.createElement("h3");
  editTitle.textContent = "집주인 정보 수정";
  editTitle.className = "owner-visit-title";

  container.appendChild(editTitle);

  // =========================
  // 입력 항목 생성 함수
  // =========================

  function createField(labelText, type, value) {

    const group = document.createElement("div");
    group.className = "owner-edit-field";

    const label = document.createElement("label");
    label.textContent = labelText;

    let input;

    if (type === "textarea") {
      input = document.createElement("textarea");
      input.rows = 3;

    } else if (type === "select") {
      input = document.createElement("select");

      const options = [
        "화요일", "수요일", "목요일",
        "금요일", "토요일", "일요일"
      ];

      if (value && !options.includes(value)) {
        options.unshift(value);
      }

      options.forEach(function (optionValue) {
        const option = document.createElement("option");
        option.value = optionValue;
        option.textContent = optionValue;
        input.appendChild(option);
      });

    } else {
      input = document.createElement("input");
      input.type = type;
    }

    input.value = value || "";

    group.appendChild(label);
    group.appendChild(input);
    container.appendChild(group);

    return input;
  }

  // =========================
  // 최근 방문날짜
  // =========================

  const recentDateInput = createField(
    "최근 방문날짜",
    "date",
    convertDateForInput(record[3])
  );

  // =========================
  // 기존 방문 기록
  // =========================

  const visitTitle = document.createElement("h3");
  visitTitle.textContent = "방문 기록";
  visitTitle.className = "owner-visit-title";

  container.appendChild(visitTitle);

  const visitList = document.createElement("div");
  visitList.className = "owner-edit-visit-list";

  container.appendChild(visitList);

  const visitEntries = [];

  function createVisitBox(dateValue, contentValue) {

    const visitBox = document.createElement("div");
    visitBox.className = "owner-visit-item owner-edit-visit";

    const heading = document.createElement("strong");
    heading.textContent =
      "방문 기록 " + (visitEntries.length + 1);

    visitBox.appendChild(heading);

    const dateLabel = document.createElement("label");
    dateLabel.textContent = "방문날짜";

    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.value = convertDateForInput(dateValue);

    dateLabel.appendChild(dateInput);
    visitBox.appendChild(dateLabel);

    const contentLabel = document.createElement("label");
    contentLabel.textContent = "방문내용";

    const contentInput = document.createElement("textarea");
    contentInput.rows = 4;
    contentInput.value = contentValue || "";

    contentLabel.appendChild(contentInput);
    visitBox.appendChild(contentLabel);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "삭제";
    deleteButton.className = "owner-delete-button";

    const entry = {
      box: visitBox,
      dateInput: dateInput,
      contentInput: contentInput,
      deleted: false
    };

    deleteButton.addEventListener("click", function () {

      if (!confirm("이 방문 기록을 삭제하시겠습니까?")) {
        return;
      }

      entry.deleted = true;
      visitBox.remove();

    });

    visitBox.appendChild(deleteButton);

    visitEntries.push(entry);
    visitList.appendChild(visitBox);
  }

  // J열부터 기존 기록 읽기
  for (let i = 9; i < record.length; i++) {

    const visitValue = String(record[i] || "").trim();

    if (!visitValue) continue;

    const parts = visitValue.split(/\r?\n/);

    const dateValue = parts.shift().trim();
    const contentValue = parts.join("\n").trim();

    createVisitBox(dateValue, contentValue);
  }

  if (visitEntries.length === 0) {
    const emptyMessage = document.createElement("div");
    emptyMessage.className = "owner-visit-empty";
    emptyMessage.textContent = "아직 방문 기록이 없습니다.";

    visitList.appendChild(emptyMessage);
  }

  // =========================
  // 새 방문 기록 입력
  // =========================

  const newVisitBox = document.createElement("div");
  newVisitBox.className = "owner-visit-item owner-edit-visit";

  const newVisitTitle = document.createElement("strong");
  newVisitTitle.textContent = "새 방문 기록 추가";

  const newVisitContent = document.createElement("textarea");
  newVisitContent.rows = 4;
  newVisitContent.placeholder = "새로운 방문내용을 입력해 주세요.";

  newVisitBox.appendChild(newVisitTitle);
  newVisitBox.appendChild(newVisitContent);

  container.appendChild(newVisitBox);

  // =========================
  // 기타 집주인 정보
  // =========================

  const basicTitle = document.createElement("h3");
  basicTitle.textContent = "기타 집주인 정보";
  basicTitle.className = "owner-visit-title";

  container.appendChild(basicTitle);

  const dayInput = createField(
    "요일",
    "select",
    record[0]
  );

  const numberInput = createField(
    "구역번호",
    "number",
    record[1]
  );

  const ownerInfoInput = createField(
    "집주인 정보",
    "text",
    record[2]
  );

  const addressInput = createField(
    "주소",
    "textarea",
    record[5]
  );

  const phoneInput = createField(
    "전화번호",
    "tel",
    record[6]
  );

  const memoInput = createField(
    "비고",
    "textarea",
    record[7]
  );

  // =========================
  // 사진 변경
  // =========================

  const photoLabel = document.createElement("label");
  photoLabel.textContent = "사진 변경";

  const photoInput = document.createElement("input");
  photoInput.type = "file";
  photoInput.accept = "image/*";

  container.appendChild(photoLabel);
  container.appendChild(photoInput);

  // =========================
  // 취소 / 저장 버튼
  // =========================

  const buttonArea = document.createElement("div");
  buttonArea.className = "owner-edit-actions";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.textContent = "취소";
  cancelButton.className = "owner-edit-button";

  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.textContent = "저장";
  saveButton.className = "owner-save-button";

  buttonArea.appendChild(cancelButton);
  buttonArea.appendChild(saveButton);

  container.appendChild(buttonArea);

 // 취소하면 수정 내용을 버리고 목록으로 돌아가기
cancelButton.addEventListener("click", function () {
  container.innerHTML = "";
  container.hidden = true;
});

  // =========================
  // 저장
  // =========================

  saveButton.addEventListener("click", async function () {

    saveButton.disabled = true;
    cancelButton.disabled = true;
    saveButton.textContent = "저장 중...";

    try {

      // 기존 방문 기록 수집
      const visits = visitEntries
        .filter(function (entry) {
          return !entry.deleted;
        })
        .map(function (entry) {
          return {
            date: entry.dateInput.value,
            content: entry.contentInput.value
          };
        });

      // 새 방문내용 추가
      const newContent = newVisitContent.value.trim();

      if (newContent) {

        if (!recentDateInput.value) {
          throw new Error("최근 방문날짜를 입력해 주세요.");
        }

        visits.push({
          date: recentDateInput.value,
          content: newContent
        });
      }

      // 사진 데이터 변환
      let photoData = "";

      if (photoInput.files[0]) {

        photoData = await new Promise(function (resolve, reject) {

          const reader = new FileReader();

          reader.onload = function () {
            resolve(reader.result);
          };

          reader.onerror = reject;

          reader.readAsDataURL(photoInput.files[0]);
        });
      }

      // 서버로 전달할 데이터
      const data = {
        action: "updateOwner",
        rowNumber: rowNumber,

        ownerDay: dayInput.value,
        ownerNumber: numberInput.value,
        ownerInfo: ownerInfoInput.value,

        visitDate: recentDateInput.value,

        ownerAddress: addressInput.value,
        ownerPhone: phoneInput.value,
        ownerMemo: memoInput.value,

        visits: visits,
        photo: photoData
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
          result.message || "수정에 실패했습니다."
        );
      }

      alert(result.message || "수정되었습니다.");

      loadOwnerList();

    } catch (error) {

      alert(
        "수정에 실패했습니다.\n\n" +
        error.message
      );

      saveButton.disabled = false;
      cancelButton.disabled = false;
      saveButton.textContent = "저장";
    }
  });
}
  
  // 재방문 화면을 처음 열 때 목록 불러오기
  loadOwnerList();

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

// 재방문 화면으로 이동
showPage("pageRevisit");

// 저장된 최신 목록 다시 불러오기
loadOwnerList();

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
