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

    if (
      button.dataset.page === "pageRevisit" ||
      button.dataset.page === "pageMap"
    ) {
      loadOwnerList();
    }

  if (button.dataset.page === "pageMap") {
  setTimeout(function () {
    if (revisitMap) {
      revisitMap.relayout();
    }
  }, 200);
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

  let selectedPhotoFile = null;

  function previewPhoto(file) {

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("이미지 파일을 선택해 주세요.");
      ownerPhoto.value = "";
      return;
    }

    selectedPhotoFile = file;

    const reader = new FileReader();

    reader.onload = function (event) {
      photoPreview.innerHTML = "";

      const image = document.createElement("img");
      image.src = event.target.result;

      photoPreview.appendChild(image);
    };

    reader.readAsDataURL(file);
  }

  ownerPhoto.addEventListener("change", function () {
    previewPhoto(ownerPhoto.files[0]);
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

  const image = document.createElement("img");

  image.src = imageUrl;
  image.alt = "집주인 사진";

  image.style.maxWidth = "100vw";
  image.style.maxHeight = "100vh";
  image.style.width = "auto";
  image.style.height = "auto";
  image.style.objectFit = "contain";
  image.style.position = "absolute";
  image.style.transformOrigin = "center center";
  image.style.touchAction = "none";
  image.style.userSelect = "none";
  image.style.webkitUserSelect = "none";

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

    event.preventDefault();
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

    event.preventDefault();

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

    if (pointers.size === 2 && startDistance > 0) {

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

      if (scale === 1) {
        moveX = 0;
        moveY = 0;
      }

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

    if (pointers.size === 0) {
      startDistance = 0;
    }
  }

  image.addEventListener("pointerup", endPointer);
  image.addEventListener("pointercancel", endPointer);

  // PC 마우스 휠 확대 및 축소
  overlay.addEventListener("wheel", function (event) {

    event.preventDefault();

    scale = Math.min(
      5,
      Math.max(
        1,
        scale + (event.deltaY < 0 ? 0.2 : -0.2)
      )
    );

    if (scale === 1) {
      moveX = 0;
      moveY = 0;
    }

    updateImage();

  }, { passive: false });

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

        // 방문기록 5개 중 가장 최근 날짜 찾기
    function getLatestVisitInfo(record) {

      let latest = null;

      // 방문기록 최대 5개 확인
      record.slice(10, 15).forEach(function (value) {

        const visitValue = String(value || "").trim();

        if (!visitValue) return;

        const visitDateText =
          visitValue.split(/\r?\n/)[0].trim();

        const inputDate = convertDateForInput(visitDateText);

        if (!inputDate) return;

        const parts = inputDate.split("-").map(Number);

        const timestamp = new Date(
          parts[0],
          parts[1] - 1,
          parts[2]
        ).getTime();

        if (!latest || timestamp > latest.timestamp) {
          latest = {
            date: visitDateText,
            timestamp: timestamp
          };
        }
      });

      // 방문기록 날짜가 없으면 기존 최근 방문날짜 사용
      if (!latest) {

        const fallbackDate = String(record[3] || "").trim();
        const inputDate = convertDateForInput(fallbackDate);

        if (inputDate) {

          const parts = inputDate.split("-").map(Number);

          latest = {
            date: fallbackDate,
            timestamp: new Date(
              parts[0],
              parts[1] - 1,
              parts[2]
            ).getTime()
          };

        } else {
          latest = {
            date: fallbackDate,
            timestamp: null
          };
        }
      }

      return latest;
    }

   // 방문날짜를 한 번만 계산
records.forEach(function (itemData) {
  itemData.latestVisit = getLatestVisitInfo(itemData.values);
});

// 가장 오래된 날짜부터 정렬
records.sort(function (a, b) {

  const dateA = a.latestVisit.timestamp;
  const dateB = b.latestVisit.timestamp;

  if (dateA === null) return dateB === null ? 0 : 1;
  if (dateB === null) return -1;

  return dateA - dateB;
});

// 지도가 열려 있으면 정렬된 목록을 지도에 표시
if (
  document.getElementById("pageMap") &&
  !document.getElementById("pageMap").classList.contains("hidden")
) {
  renderRevisitMap(records);
}

   const fragment = document.createDocumentFragment();

records.forEach(function (itemData) {

      // 실제 스프레드시트 행 번호와 데이터
      const rowNumber = itemData.rowNumber;
      const record = itemData.values;
      
      console.log("구역번호:", record[1]);
      console.log("전달받은 링크주소:", itemData.linkUrl);
      
      // 방문기록 중 가장 최근 날짜
     const latestVisit = itemData.latestVisit;

      const item = document.createElement("div");
      item.className = "owner-list-item";

      // 왼쪽 원형 사진
    const photo = document.createElement("img");
photo.className = "owner-list-photo";
photo.alt = "집주인 사진";
photo.loading = "lazy";
photo.decoding = "async";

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

if (document.body.classList.contains("dark")) {
  date.style.setProperty("color", "#ffffff", "important");
} else {
  date.style.setProperty("color", "#000000", "important");
}

const dateMatch = String(latestVisit.date || "").match(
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
  date.textContent = latestVisit.date || "";
}

// 첫째 줄: 최근 방문날짜
top.appendChild(date);

// 둘째 줄: 요일 왼쪽 정렬 + 구역번호 오른쪽 정렬
const dayRegion = document.createElement("div");

dayRegion.style.display = "flex";
dayRegion.style.justifyContent = "space-between";
dayRegion.style.alignItems = "center";
dayRegion.style.width = "100%";

const title = document.createElement("div");
title.className = "owner-list-title";
title.textContent = record[0] || "";

const region = document.createElement("div");
region.className = "owner-list-region";

// 기존 구역번호 링크 기능 유지
const regionLinkUrl = itemData.linkUrl || "";

if (/^https?:\/\//i.test(String(regionLinkUrl).trim())) {

  const regionLink = document.createElement("a");

  regionLink.href = String(regionLinkUrl).trim();
  regionLink.target = "_blank";
  regionLink.rel = "noopener noreferrer";
  regionLink.textContent = record[1] || "";

  region.appendChild(regionLink);

} else {
  region.textContent = record[1] || "";
}

dayRegion.appendChild(title);
dayRegion.appendChild(region);

// 셋째 줄: 집주인 정보
const summary = document.createElement("div");
summary.className = "owner-list-summary";
summary.textContent = record[2] || "";

// 넷째 줄: 비고
const memo = document.createElement("div");
memo.className = "owner-list-memo";
memo.textContent = String(record[7] || "").trim();

info.appendChild(top);
info.appendChild(dayRegion);
info.appendChild(summary);

if (memo.textContent) {
  info.appendChild(memo);
}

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
actions.appendChild(phoneButton);
actions.appendChild(addressButton);
actions.appendChild(viewButton);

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

fragment.appendChild(item);
    });

    ownerList.appendChild(fragment);
  }
  
// ========================================
// 카카오맵 재방문 지도
// ========================================

let revisitMap = null;
let revisitMarkers = [];
let userLocationMarker = null;
let kakaoGeocoder = null;

let activeRevisitPopup = null;

// 지도 팝업 닫기
function closeRevisitPopup() {
  if (activeRevisitPopup) {
    activeRevisitPopup.setMap(null);
    activeRevisitPopup = null;
  }
}

// 카카오맵 초기화
function initializeRevisitMap() {

  if (revisitMap) return;

  const mapElement = document.getElementById("revisitMap");

  if (!mapElement || !window.kakao || !kakao.maps) {
    console.error("카카오맵 SDK를 불러오지 못했습니다.");
    return;
  }

   revisitMap = new kakao.maps.Map(mapElement, {
    center: new kakao.maps.LatLng(36.5, 127.8),
    level: 13
  });

  kakaoGeocoder = new kakao.maps.services.Geocoder();

  // 지도 빈 곳을 클릭하면 팝업 닫기
  kakao.maps.event.addListener(
    revisitMap,
    "click",
    closeRevisitPopup
  );
}


// 주소를 위도·경도로 변환
function getAddressCoordinates(address) {

  return new Promise(function (resolve) {

    if (!address || !kakaoGeocoder) {
      resolve(null);
      return;
    }

    const cacheKey = "revisitKakaoMap_" + address.trim();

    // 저장된 좌표가 있으면 재사용
    try {

      const cached = localStorage.getItem(cacheKey);

      if (cached) {
        resolve(JSON.parse(cached));
        return;
      }

    } catch (error) {
      console.warn("지도 좌표 캐시 확인 실패:", error);
    }

    // 기존처럼 성북구를 기본 지역으로 추가
    const normalizedAddress = address
      .trim()
      .replace(/\s+/g, " ");

    const searchAddress =
      "서울특별시 성북구 " + normalizedAddress;

    kakaoGeocoder.addressSearch(
      searchAddress,
      function (result, status) {

        if (
          status !== kakao.maps.services.Status.OK ||
          !result.length
        ) {
          resolve(null);
          return;
        }

        const coordinates = {
          lat: Number(result[0].y),
          lng: Number(result[0].x)
        };

        try {

          localStorage.setItem(
            cacheKey,
            JSON.stringify(coordinates)
          );

        } catch (error) {
          console.warn("지도 좌표 저장 실패:", error);
        }

        resolve(coordinates);
      }
    );

  });
}


// 숫자가 표시되는 원형 지도 핀
function createNumberIcon(number, position, onClick) {

  const content = document.createElement("div");

  content.textContent = number;

  content.style.width = "18px";
  content.style.height = "18px";
  content.style.borderRadius = "50%";
  content.style.background = "#234563";
  content.style.border = "1px solid #ffffff";
  content.style.color = "#ffffff";
  content.style.fontSize = "12px";
  content.style.fontWeight = "700";
  content.style.display = "flex";
  content.style.alignItems = "center";
  content.style.justifyContent = "center";
   content.style.boxShadow = "0 2px 5px rgba(0,0,0,0.4)";
  content.style.cursor = "pointer";

  // 번호를 클릭하면 해당 팝업 열기
  content.addEventListener("click", function (event) {
    event.stopPropagation();

    if (typeof onClick === "function") {
      onClick();
    }
  });

  const overlay = new kakao.maps.CustomOverlay({
    position: position,
    content: content,
    yAnchor: 1,
    zIndex: 2
  });

  return overlay;
}


// 재방문 목록 지도 표시
async function renderRevisitMap(records) {

  initializeRevisitMap();

  if (!revisitMap || !kakaoGeocoder) return;

  revisitMarkers.forEach(function (marker) {
    marker.setMap(null);
  });

  revisitMarkers = [];

  const status = document.getElementById("mapStatus");

  if (status) {
    status.textContent = "주소 위치를 확인하고 있습니다.";
  }

  revisitMap.relayout();

  const myLocation = await showMyLocation();

  const bounds = new kakao.maps.LatLngBounds();

  let successCount = 0;
  let addressCount = 0;

   if (myLocation) {
    bounds.extend(myLocation);
  }

  for (let i = 0; i < records.length; i++) {

    const itemData = records[i];
    const record = itemData.values;

    const address = String(record[5] || "").trim();

    if (!address) continue;

    addressCount++;

    const coordinates = await getAddressCoordinates(address);

    if (!coordinates) continue;

    const position = new kakao.maps.LatLng(
      coordinates.lat,
      coordinates.lng
    );

    // 방문 기록 중 가장 최근 날짜와 내용 찾기
    let latestVisit = null;

    for (let j = 10; j < record.length; j++) {

      const visitValue = String(record[j] || "").trim();

      if (!visitValue) continue;

      const parts = visitValue.split(/\r?\n/);

      const visitDate = parts.shift().trim();
      const visitContent = parts.join("\n").trim();

      const inputDate = convertDateForInput(visitDate);

      if (!inputDate) continue;

      const dateParts = inputDate.split("-").map(Number);

      const timestamp = new Date(
        dateParts[0],
        dateParts[1] - 1,
        dateParts[2]
      ).getTime();

      if (!latestVisit || timestamp > latestVisit.timestamp) {

        latestVisit = {
          date: visitDate,
          content: visitContent,
          timestamp: timestamp
        };
      }
    }

    // 방문 기록이 없으면 기본 최근 방문날짜 사용
    if (!latestVisit) {
      latestVisit = {
        date: String(record[3] || "").trim(),
        content: ""
      };
    }

    // 날짜 표시 형식
    let displayDate = latestVisit.date || "";

    const dateMatch = displayDate.match(
      /^(\d{4})[.년/-]\s*(\d{1,2})[.월/-]\s*(\d{1,2})/
    );

    if (dateMatch) {

      const year = Number(dateMatch[1]);
      const month = Number(dateMatch[2]);
      const day = Number(dateMatch[3]);

      const visitDay = new Date(year, month - 1, day);

      const weekDays = [
        "일", "월", "화", "수", "목", "금", "토"
      ];

      displayDate =
        year + ". " +
        String(month).padStart(2, "0") + ". " +
        String(day).padStart(2, "0") +
        " (" + weekDays[visitDay.getDay()] + ")";
    }

    // 번호 핀 생성
    const marker = createNumberIcon(
      successCount + 1,
      position,
      function () {

      closeRevisitPopup();

        const popup = document.createElement("div");

        popup.style.background = "#ffffff";
        popup.style.color = "#253443";
        popup.style.padding = "12px";
        popup.style.minWidth = "190px";
        popup.style.maxWidth = "260px";
        popup.style.borderRadius = "8px";
        popup.style.boxShadow = "0 2px 10px rgba(0,0,0,0.25)";
        popup.style.fontSize = "14px";
        popup.style.lineHeight = "1.7";
        popup.style.position = "relative";

               // 닫기 버튼
        const closeButton = document.createElement("button");

        closeButton.textContent = "×";
        closeButton.style.position = "absolute";
        closeButton.style.right = "7px";
        closeButton.style.top = "3px";
        closeButton.style.border = "none";
        closeButton.style.background = "transparent";
        closeButton.style.fontSize = "22px";
        closeButton.style.color = "#555";
        closeButton.style.cursor = "pointer";

        closeButton.addEventListener("click", function () {
  closeRevisitPopup();
});

        popup.appendChild(closeButton);

        // 최근 방문날짜
        const dateLine = document.createElement("div");

        dateLine.textContent = displayDate;
        dateLine.style.fontWeight = "700";
        dateLine.style.marginBottom = "5px";

        popup.appendChild(dateLine);

       // 요일 + 구역번호 같은 줄에 표시
const dayNumberLine = document.createElement("div");

dayNumberLine.style.display = "flex";
dayNumberLine.style.justifyContent = "space-between";
dayNumberLine.style.alignItems = "center";
dayNumberLine.style.width = "100%";
dayNumberLine.style.fontWeight = "700";

// 왼쪽 요일
const dayLine = document.createElement("div");
dayLine.textContent = record[0] || "";

// 오른쪽 구역번호
const numberLine = document.createElement("div");

if (/^https?:\/\//i.test(String(itemData.linkUrl || "").trim())) {
  const numberLink = document.createElement("a");

  numberLink.href = String(itemData.linkUrl).trim();
  numberLink.target = "_blank";
  numberLink.rel = "noopener noreferrer";
  numberLink.textContent = record[1] || "";
  numberLink.style.fontWeight = "700";
  numberLink.style.fontSize = "17px";

  numberLine.appendChild(numberLink);
} else {
  numberLine.textContent = record[1] || "";
  numberLine.style.fontWeight = "700";
  numberLine.style.fontSize = "17px";
}

dayNumberLine.appendChild(dayLine);
dayNumberLine.appendChild(numberLine);

popup.appendChild(dayNumberLine);
        
        if (/^https?:\/\//i.test(String(itemData.linkUrl || "").trim())) {

          const numberLink = document.createElement("a");

          numberLink.href = String(itemData.linkUrl).trim();
          numberLink.target = "_blank";
          numberLink.rel = "noopener noreferrer";
          numberLink.textContent = record[1] || "";
          numberLink.style.fontWeight = "700";
          numberLink.style.fontSize = "17px";

          numberLine.appendChild(numberLink);

        } else {

          numberLine.textContent = record[1] || "";
          numberLine.style.fontWeight = "700";
          numberLine.style.fontSize = "17px";
        }

        popup.appendChild(numberLine);

        // 집주인 정보
        const ownerInfo = document.createElement("div");

        ownerInfo.textContent = record[2] || "";
        ownerInfo.style.fontWeight = "700";

        popup.appendChild(ownerInfo);

        // 비고
        const memo = document.createElement("div");

        memo.textContent = String(record[7] || "").trim();
        memo.style.fontWeight = "700";

        if (memo.textContent) {
          popup.appendChild(memo);
        }

        // 방문 기록의 마지막 기록 내용 제목
const visitTitle = document.createElement("div");

visitTitle.textContent = "최근 방문 내용";
visitTitle.style.fontWeight = "700";
visitTitle.style.marginTop = "8px";
visitTitle.style.borderTop = "1px solid #dddddd";
visitTitle.style.paddingTop = "6px";

popup.appendChild(visitTitle);

// 실제 마지막 방문 기록 내용
const visitText = document.createElement("div");

visitText.textContent =
  latestVisit.content || "방문 기록이 없습니다.";

visitText.style.whiteSpace = "pre-wrap";
visitText.style.overflowWrap = "anywhere";

popup.appendChild(visitText);

// 도보 / 자동차 길찾기 버튼 영역
const routeButtons = document.createElement("div");

routeButtons.style.display = "flex";
routeButtons.style.gap = "8px";
routeButtons.style.marginTop = "12px";

function createRouteButton(label, mode) {

  const button = document.createElement("button");

  button.type = "button";
  button.textContent = label;

  button.style.flex = "1";
  button.style.padding = "9px 5px";
  button.style.border = "none";
  button.style.borderRadius = "6px";
  button.style.background = "#234563";
  button.style.color = "#ffffff";
  button.style.fontSize = "14px";
  button.style.fontWeight = "700";
  button.style.cursor = "pointer";

  button.addEventListener("click", function () {

    if (!myLocation) {
      alert("현재 위치를 확인할 수 없습니다. 위치 권한을 확인해 주세요.");
      return;
    }

    const startName = encodeURIComponent("현재 위치");
    const destinationName = encodeURIComponent(
      String(record[1] || "방문할 집")
    );

    const startLat = myLocation.getLat();
    const startLng = myLocation.getLng();

    const endLat = position.getLat();
    const endLng = position.getLng();

    const routeUrl =
      "https://map.kakao.com/link/by/" + mode + "/" +
      startName + "," + startLat + "," + startLng + "/" +
      destinationName + "," + endLat + "," + endLng;

    window.open(routeUrl, "_blank");

  });

  return button;
}

// 걸어서 버튼
routeButtons.appendChild(
  createRouteButton("🚶 걸어서", "walk")
);

// 자동차 버튼
routeButtons.appendChild(
  createRouteButton("🚗 자동차", "car")
);

popup.appendChild(routeButtons);

activeRevisitPopup = new kakao.maps.CustomOverlay({
  position: position,
  content: popup,
  yAnchor: 1.3,
  zIndex: 20
});

activeRevisitPopup.setMap(revisitMap);
      }
    );

    marker.setMap(revisitMap);

    revisitMarkers.push(marker);

    bounds.extend(position);

    successCount++;

    if (status) {
      status.textContent =
        "주소 확인 중: " + successCount + " / " + addressCount;
    }
  }

  if (!bounds.isEmpty()) {
    revisitMap.setBounds(bounds, 35);
  }

  if (status) {

    status.textContent = "";
    status.style.display = "none";

    const popup = document.createElement("div");

    popup.style.position = "fixed";
    popup.style.top = "75px";
    popup.style.left = "50%";
    popup.style.transform = "translateX(-50%)";
    popup.style.background = "#ffffff";
    popup.style.color = "#253443";
    popup.style.padding = "12px 38px 12px 16px";
    popup.style.borderRadius = "8px";
    popup.style.boxShadow = "0 2px 10px rgba(0,0,0,0.25)";
    popup.style.fontSize = "14px";
    popup.style.fontWeight = "700";
    popup.style.zIndex = "9999";
    popup.style.whiteSpace = "nowrap";

    popup.textContent =
      addressCount === 0
        ? "등록된 주소가 없습니다."
        : "전체 주소 " + addressCount +
          "개 중 지도 표시 " + successCount + "개";

    const closeButton = document.createElement("button");

    closeButton.textContent = "×";
    closeButton.style.position = "absolute";
    closeButton.style.right = "7px";
    closeButton.style.top = "3px";
    closeButton.style.border = "none";
    closeButton.style.background = "transparent";
    closeButton.style.fontSize = "22px";
    closeButton.style.color = "#555555";
    closeButton.style.cursor = "pointer";

    closeButton.addEventListener("click", function () {
      popup.remove();
    });

    popup.appendChild(closeButton);
    document.body.appendChild(popup);
   
  }

  setTimeout(function () {
    revisitMap.relayout();
  }, 300);

}


// 현재 내 위치 표시
function showMyLocation() {

  return new Promise(function (resolve) {

    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(

      function (position) {

        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        const location = new kakao.maps.LatLng(lat, lng);

        if (userLocationMarker) {
          userLocationMarker.setMap(null);
        }

        const content = document.createElement("div");

        content.textContent = "●";
        content.style.color = "#1677ff";
        content.style.fontSize = "18px";
        content.style.textShadow =
          "0 0 3px #ffffff, 0 0 5px #ffffff";

        userLocationMarker = new kakao.maps.CustomOverlay({
          position: location,
          content: content,
          yAnchor: 0.5,
          zIndex: 10
        });

        userLocationMarker.setMap(revisitMap);

        resolve(location);

      },

      function (error) {

        console.warn("현재 위치를 가져오지 못했습니다:", error);

        const status = document.getElementById("mapStatus");

        if (status) {
          status.textContent =
            "현재 위치를 표시하려면 위치 권한을 허용해 주세요.";
        }

        resolve(null);

      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000
      }

    );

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

   // 사진 표시
if (record[4]) {

  const image = document.createElement("img");

  image.src = getDriveImageUrl(record[4]);
  image.alt = "집주인 사진";
  image.className = "owner-detail-photo";

  image.style.display = "block";
  image.style.width = "100%";
  image.style.maxWidth = "100%";
  image.style.height = "auto";
  image.style.boxSizing = "border-box";
  image.style.objectFit = "contain";
  image.style.cursor = "zoom-in";

  image.addEventListener("click", function () {
    openPhotoViewer(image.src);
  });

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

        value = document.createElement("a");
        value.textContent = values[index];

        value.href =
          "https://map.naver.com/p/search/" +
          encodeURIComponent(values[index]);

        value.target = "_blank";
        value.rel = "noopener noreferrer";

      } else if (index === 5 && values[index]) {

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
    // =========================

    const visitTitle = document.createElement("h3");

    visitTitle.textContent = "방문 기록";
    visitTitle.className = "owner-visit-title";

    container.appendChild(visitTitle);

    let visitCount = 0;

   for (let i = 10; i < record.length; i++) {

      const visitValue = String(record[i] || "").trim();

      if (!visitValue) continue;

      visitCount++;

      const parts = visitValue.split(/\r?\n/);

      const visitDate = parts.shift().trim();
      const visitContent = parts.join("\n").trim();

      const visitBox = document.createElement("div");

      visitBox.className = "owner-visit-item";

      visitBox.style.width = "100%";
      visitBox.style.boxSizing = "border-box";

     const dateLine = document.createElement("div");

dateLine.className = "owner-visit-date";
dateLine.textContent = visitDate;
      
      const contentLine = document.createElement("div");

      contentLine.className = "owner-visit-text";
      contentLine.textContent = visitContent;

      contentLine.style.whiteSpace = "pre-wrap";
      contentLine.style.overflowWrap = "anywhere";

      visitBox.appendChild(dateLine);
      visitBox.appendChild(contentLine);

      container.appendChild(visitBox);
    }

    if (visitCount === 0) {

      const emptyMessage = document.createElement("div");

      emptyMessage.className = "owner-visit-empty";
      emptyMessage.textContent = "아직 방문 기록이 없습니다.";

      container.appendChild(emptyMessage);
    }

    // =========================
    // 닫기 / 수정 / 추가 버튼
    // =========================

    const buttonArea = document.createElement("div");

    buttonArea.className = "owner-edit-actions";

   const closeButton = document.createElement("button");
closeButton.type = "button";
closeButton.textContent = "닫기";
closeButton.className = "owner-edit-button owner-detail-close-button";

const editButton = document.createElement("button");
editButton.type = "button";
editButton.textContent = "수정";
editButton.className = "owner-edit-button owner-detail-edit-button";

const addButton = document.createElement("button");
addButton.type = "button";
addButton.textContent = "추가";
addButton.className = "owner-save-button owner-detail-add-button";

    buttonArea.appendChild(closeButton);
    buttonArea.appendChild(editButton);
    buttonArea.appendChild(addButton);

    container.appendChild(buttonArea);

    // 상세 화면 닫기
    closeButton.addEventListener("click", function () {

      container.innerHTML = "";
      container.hidden = true;

    });

    // 기본 정보 수정
    editButton.addEventListener("click", function () {

      renderOwnerEdit(container, record, rowNumber);

    });

    // 방문 기록 추가
       addButton.addEventListener("click", function () {

      renderOwnerAdd(container, record, rowNumber);

    });

  }

  // =========================
  // 집주인 정보 수정 화면
  // 기본 정보만 수정
  // =========================

  function renderOwnerEdit(container, record, rowNumber) {

    container.innerHTML = "";

    const editTitle = document.createElement("h3");
    editTitle.textContent = "집주인 정보 수정";
    editTitle.className = "owner-visit-title";

    container.appendChild(editTitle);

    // 입력 항목 생성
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
  "text",
  record[5]
);
addressInput.id = "editOwnerAddress";

    const phoneInput = createField(
      "전화번호",
      "tel",
      record[6]
    );

   const memoInput = createField(
  "비고",
  "text",
  record[7]
);
memoInput.id = "editOwnerMemo";

    // 사진 변경
    const photoGroup = document.createElement("div");
    photoGroup.className = "owner-edit-field";

    const photoLabel = document.createElement("label");
    photoLabel.textContent = "사진 변경";

    const photoInput = document.createElement("input");
    photoInput.type = "file";
    photoInput.accept = "image/*";

    photoGroup.appendChild(photoLabel);
    photoGroup.appendChild(photoInput);

    container.appendChild(photoGroup);

    // 닫기 / 저장
    const buttonArea = document.createElement("div");
    buttonArea.className = "owner-edit-actions";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.textContent = "닫기";
    closeButton.className =
    "owner-edit-button owner-detail-close-button";

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.textContent = "저장";
    saveButton.className = "owner-save-button";

    buttonArea.appendChild(closeButton);
    buttonArea.appendChild(saveButton);

    container.appendChild(buttonArea);

    // 닫기: 상세 화면으로 돌아가기
    closeButton.addEventListener("click", function () {
      renderOwnerDetail(container, record, rowNumber);
    });

    // 저장
    saveButton.addEventListener("click", async function () {

      saveButton.disabled = true;
      closeButton.disabled = true;
      saveButton.textContent = "저장 중...";

      try {

        // 기존 방문 기록은 그대로 보존
        const visits = [];

       for (let i = 10; i < record.length; i++) {

          const visitValue = String(record[i] || "").trim();

          if (!visitValue) continue;

          const parts = visitValue.split(/\r?\n/);

          visits.push({
            date: parts.shift().trim(),
            content: parts.join("\n").trim()
          });
        }

        // 사진 변환
        let photoData = "";

        if (photoInput.files[0]) {

          const file = photoInput.files[0];

          if (!file.type.startsWith("image/")) {
            throw new Error("이미지 파일을 선택해 주세요.");
          }

          photoData = await new Promise(function (resolve, reject) {

            const reader = new FileReader();

            reader.onload = function () {
              resolve(reader.result);
            };

            reader.onerror = reject;

            reader.readAsDataURL(file);
          });
        }

        const data = {
          action: "updateOwner",
          rowNumber: rowNumber,

          ownerDay: dayInput.value,
          ownerNumber: numberInput.value,
          ownerInfo: ownerInfoInput.value,

          // 최근 방문날짜 유지
          visitDate: record[3],

          ownerAddress: addressInput.value,
          ownerPhone: phoneInput.value,
          ownerMemo: memoInput.value,

          // 기존 방문 기록 유지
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
        closeButton.disabled = false;
        saveButton.textContent = "저장";
      }
    });
  }


  // =========================
  // 방문 기록 추가 화면
  // =========================

  function renderOwnerAdd(container, record, rowNumber) {

    container.innerHTML = "";
 

    // =========================
    // 기존 방문기록 표시
    // =========================

    const visitTitle = document.createElement("h3");
    visitTitle.textContent = "방문기록";
    visitTitle.className = "owner-visit-title";

    container.appendChild(visitTitle);

    let visitCount = 0;

   const visits = [];

// 방문기록 수정 팝업 함수
function openVisitEditor(visitIndex) {

  const visit = visits[visitIndex];

  const overlay = document.createElement("div");

  overlay.style.position = "fixed";
  overlay.style.inset = "0";
  overlay.style.background = "rgba(0,0,0,0.6)";
  overlay.style.zIndex = "99998";
  overlay.style.display = "flex";
  overlay.style.alignItems = "center";
  overlay.style.justifyContent = "center";
  overlay.style.padding = "16px";
  overlay.style.boxSizing = "border-box";

  const popup = document.createElement("div");

  popup.style.width = "100%";
  popup.style.maxWidth = "450px";
  popup.style.background = "white";
  popup.style.borderRadius = "12px";
  popup.style.padding = "18px";
  popup.style.boxSizing = "border-box";
  popup.style.color = "#253443";

  const title = document.createElement("h3");
  title.textContent = (visitIndex + 1) + "번째 방문기록 수정";

  const dateLabel = document.createElement("label");
  dateLabel.textContent = "방문날짜";
  dateLabel.style.display = "block";
  dateLabel.style.fontWeight = "700";
  dateLabel.style.marginBottom = "6px";

  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.value = convertDateForInput(visit.date);

  dateInput.style.display = "block";
  dateInput.style.width = "200px";
  dateInput.style.maxWidth = "100%";
  dateInput.style.height = "30px";
  dateInput.style.margin = "0 auto 14px auto";
  dateInput.style.padding = "0";
  dateInput.style.fontSize = "14px";
  dateInput.style.textAlign = "center";
  dateInput.style.lineHeight = "30px";
  dateInput.style.boxSizing = "border-box";
  dateInput.style.border = "2px solid #66839d";
  dateInput.style.borderRadius = "25px";
  dateInput.style.appearance = "none";
  dateInput.style.webkitAppearance = "none";

  const contentLabel = document.createElement("label");
  contentLabel.textContent = "방문내용";
  contentLabel.style.display = "block";
  contentLabel.style.fontWeight = "700";
  contentLabel.style.marginBottom = "6px";

  const contentInput = document.createElement("textarea");
  contentInput.rows = 5;
  contentInput.value = visit.content;
  contentInput.style.width = "100%";
  contentInput.style.boxSizing = "border-box";
  contentInput.style.padding = "10px";
  contentInput.style.fontFamily = "inherit";
  contentInput.style.fontSize = "15px";
  contentInput.style.resize = "vertical";

  const buttons = document.createElement("div");

  buttons.style.display = "flex";
  buttons.style.justifyContent = "flex-end";
  buttons.style.gap = "10px";
  buttons.style.marginTop = "16px";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.textContent = "취소";
  cancelButton.style.color = "red";

  const applyButton = document.createElement("button");
  applyButton.type = "button";
  applyButton.textContent = "적용";

  [cancelButton, applyButton].forEach(function (button) {
    button.style.minWidth = "100px";
    button.style.height = "52px";
    button.style.padding = "10px 22px";
    button.style.fontSize = "20px";
    button.style.fontWeight = "700";
    button.style.border = "none";
    button.style.borderRadius = "8px";
    button.style.cursor = "pointer";
  });

  cancelButton.addEventListener("click", function () {
    overlay.remove();
  });

  applyButton.addEventListener("click", async function () {

    if (!dateInput.value) {
      alert("방문날짜를 입력해 주세요.");
      return;
    }

    if (!contentInput.value.trim()) {
      alert("방문내용을 입력해 주세요.");
      return;
    }

    applyButton.disabled = true;
    cancelButton.disabled = true;
    applyButton.textContent = "저장 중...";

    try {

      const updatedVisits = visits.map(function (item) {
        return {
          date: item.date,
          content: item.content
        };
      });

      updatedVisits[visitIndex] = {
        date: dateInput.value,
        content: contentInput.value.trim()
      };

      const data = {
        action: "updateOwner",
        rowNumber: rowNumber,

        ownerDay: record[0],
        ownerNumber: record[1],
        ownerInfo: record[2],

        // 최근 방문날짜는 그대로 유지
        visitDate: record[3],

        ownerAddress: record[5],
        ownerPhone: record[6],
        ownerMemo: record[7],

        visits: updatedVisits,

        // 사진 변경 없음
        photo: ""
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
          result.message || "방문기록 수정에 실패했습니다."
        );
      }

      overlay.remove();

      alert("방문기록이 수정되었습니다.");

      loadOwnerList();

    } catch (error) {

      alert(
        "방문기록 수정에 실패했습니다.\n\n" +
        error.message
      );

      applyButton.disabled = false;
      cancelButton.disabled = false;
      applyButton.textContent = "적용";
    }
  });

  buttons.appendChild(cancelButton);
  buttons.appendChild(applyButton);

  popup.appendChild(title);
  popup.appendChild(dateLabel);
  popup.appendChild(dateInput);
  popup.appendChild(contentLabel);
  popup.appendChild(contentInput);
  popup.appendChild(buttons);

  overlay.appendChild(popup);

  document.body.appendChild(overlay);
}

for (let i = 10; i < record.length; i++) {
  
      const visitValue = String(record[i] || "").trim();

      if (!visitValue) continue;

      const parts = visitValue.split(/\r?\n/);

      const date = parts.shift().trim();
      const content = parts.join("\n").trim();

     visits.push({
  date: date,
  content: content
});

visitCount++;

// 현재 방문기록의 정확한 번호 저장
const visitIndex = visits.length - 1;

const visitBox = document.createElement("div");
visitBox.className = "owner-visit-item";

visitBox.style.width = "100%";
visitBox.style.boxSizing = "border-box";
visitBox.style.border = "1px solid #d5dbe1";
visitBox.style.borderRadius = "8px";
visitBox.style.padding = "12px";
visitBox.style.marginBottom = "10px";

// 제목과 수정 / 삭제 아이콘
const headingArea = document.createElement("div");

headingArea.style.display = "flex";
headingArea.style.justifyContent = "space-between";
headingArea.style.alignItems = "center";
headingArea.style.marginBottom = "6px";

const heading = document.createElement("strong");
heading.textContent = visitCount + "번째 방문기록";

// 오른쪽 아이콘 영역
const iconArea = document.createElement("div");

iconArea.style.display = "flex";
iconArea.style.alignItems = "center";
iconArea.style.gap = "8px";

// 수정 아이콘
const editButton = document.createElement("button");
editButton.type = "button";
editButton.textContent = "✏️";
editButton.title = "방문기록 수정";
editButton.setAttribute("aria-label", "방문기록 수정");

editButton.style.border = "none";
editButton.style.background = "transparent";
editButton.style.fontSize = "20px";
editButton.style.cursor = "pointer";
editButton.style.padding = "4px 8px";

editButton.addEventListener("click", function () {
  openVisitEditor(visitIndex);
});

iconArea.appendChild(editButton);

// 마지막 방문기록에만 휴지통 표시
const isLastVisit = !record.slice(i + 1).some(function (value) {
  return String(value || "").trim() !== "";
});

if (isLastVisit) {

  const deleteVisitButton = document.createElement("button");

  deleteVisitButton.type = "button";
  deleteVisitButton.textContent = "🗑️";
  deleteVisitButton.title = "마지막 방문기록 삭제";
  deleteVisitButton.setAttribute(
    "aria-label",
    "마지막 방문기록 삭제"
  );

  deleteVisitButton.style.border = "none";
  deleteVisitButton.style.background = "transparent";
  deleteVisitButton.style.fontSize = "20px";
  deleteVisitButton.style.cursor = "pointer";
  deleteVisitButton.style.padding = "4px 8px";

  deleteVisitButton.addEventListener("click", async function () {

    if (!confirm("마지막 방문기록을 삭제하시겠습니까?")) {
      return;
    }

    deleteVisitButton.disabled = true;
    deleteVisitButton.textContent = "⏳";

    try {

      const updatedVisits = visits.slice();

      updatedVisits.splice(visitIndex, 1);

      const latestVisitDate = updatedVisits.length
        ? updatedVisits[updatedVisits.length - 1].date
        : "";

      const data = {
        action: "updateOwner",
        rowNumber: rowNumber,

        ownerDay: record[0],
        ownerNumber: record[1],
        ownerInfo: record[2],

        // 삭제 후 가장 최근 방문날짜로 갱신
        visitDate: latestVisitDate,

        ownerAddress: record[5],
        ownerPhone: record[6],
        ownerMemo: record[7],

        visits: updatedVisits,

        // 사진 변경 없음
        photo: ""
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
          result.message || "방문기록 삭제에 실패했습니다."
        );
      }

      alert("마지막 방문기록이 삭제되었습니다.");

      loadOwnerList();

    } catch (error) {

      alert(
        "방문기록 삭제에 실패했습니다.\n\n" +
        error.message
      );

      deleteVisitButton.disabled = false;
      deleteVisitButton.textContent = "🗑️";
    }
  });

  iconArea.appendChild(deleteVisitButton);
}

headingArea.appendChild(heading);
headingArea.appendChild(iconArea);

const dateLine = document.createElement("div");
dateLine.className = "owner-visit-date";
dateLine.textContent = "방문날짜 : " + date;

const contentLine = document.createElement("div");
contentLine.className = "owner-visit-text";
contentLine.textContent = content;

visitBox.appendChild(headingArea);
visitBox.appendChild(dateLine);
visitBox.appendChild(contentLine);

container.appendChild(visitBox);
    }

    if (visitCount === 0) {

      const emptyMessage = document.createElement("div");
      emptyMessage.className = "owner-visit-empty";
      emptyMessage.textContent = "아직 방문기록이 없습니다.";

      container.appendChild(emptyMessage);
    }

    // =========================
    // 이번 방문 기록
    // =========================

    const newTitle = document.createElement("h3");
    newTitle.textContent = "이번 방문 기록";
    newTitle.className = "owner-visit-title";

    container.appendChild(newTitle);

const dateGroup = document.createElement("div");
dateGroup.className = "owner-edit-field owner-new-date-group";

const dateLabel = document.createElement("label");
dateLabel.textContent = "이번 방문날짜";

const newDateInput = document.createElement("input");
newDateInput.type = "date";
newDateInput.className = "owner-new-date-input";

newDateInput.style.display = "block";
newDateInput.style.width = "100%";
newDateInput.style.minWidth = "0";
newDateInput.style.maxWidth = "100%";
newDateInput.style.boxSizing = "border-box";
newDateInput.style.padding = "14px 8px";
newDateInput.style.fontSize = "16px";
newDateInput.style.textAlign = "center";

    const today = new Date();

    newDateInput.value =
      today.getFullYear() + "-" +
      String(today.getMonth() + 1).padStart(2, "0") + "-" +
      String(today.getDate()).padStart(2, "0");

    dateGroup.appendChild(dateLabel);
    dateGroup.appendChild(newDateInput);

    container.appendChild(dateGroup);

    const contentGroup = document.createElement("div");
    contentGroup.className = "owner-edit-field";

    const contentLabel = document.createElement("label");
    contentLabel.textContent = "방문내용";

   const newContentInput = document.createElement("textarea");
newContentInput.rows = 4;
newContentInput.style.width = "100%";
newContentInput.style.minHeight = "110px";
newContentInput.style.boxSizing = "border-box";
newContentInput.style.padding = "10px";
newContentInput.style.lineHeight = "1.5";
newContentInput.style.resize = "vertical";
newContentInput.placeholder =
  "필수: 이번 방문 내용 입력";

    contentGroup.appendChild(contentLabel);
    contentGroup.appendChild(newContentInput);

    container.appendChild(contentGroup);

    // =========================
    // 닫기 / 저장 버튼
    // =========================

    const buttonArea = document.createElement("div");
    buttonArea.className = "owner-edit-actions";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.textContent = "닫기";
    closeButton.className =
    "owner-edit-button owner-detail-close-button";

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.textContent = "저장";
    saveButton.className = "owner-save-button";

    buttonArea.appendChild(closeButton);
    buttonArea.appendChild(saveButton);

    container.appendChild(buttonArea);

    // 닫기: 상세 화면으로 돌아가기
    closeButton.addEventListener("click", function () {
      renderOwnerDetail(container, record, rowNumber);
    });

    // =========================
    // 방문기록 저장
    // =========================

    saveButton.addEventListener("click", async function () {

      if (!newDateInput.value) {
        alert("이번 방문날짜를 입력해 주세요.");
        return;
      }

      if (!newContentInput.value.trim()) {
        alert("방문내용을 입력해 주세요.");
        return;
      }

      saveButton.disabled = true;
      closeButton.disabled = true;
      saveButton.textContent = "저장 중...";

      try {

        // 기존 방문기록은 그대로 유지
        const updatedVisits = visits.slice();

        // 새로운 방문기록 추가
        updatedVisits.push({
          date: newDateInput.value,
          content: newContentInput.value.trim()
        });

        const data = {
          action: "updateOwner",
          rowNumber: rowNumber,

          // 기본정보는 변경하지 않음
          ownerDay: record[0],
          ownerNumber: record[1],
          ownerInfo: record[2],

          // 최근 방문날짜 갱신
          visitDate: newDateInput.value,

          ownerAddress: record[5],
          ownerPhone: record[6],
          ownerMemo: record[7],

          visits: updatedVisits,

          // 사진 변경 없음
          photo: ""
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
            result.message || "방문기록 저장에 실패했습니다."
          );
        }

        alert(result.message || "방문기록이 저장되었습니다.");

        loadOwnerList();

      } catch (error) {

        alert(
          "방문기록 저장에 실패했습니다.\n\n" +
          error.message
        );

        saveButton.disabled = false;
        closeButton.disabled = false;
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
        const photoFile = selectedPhotoFile;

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

ownerPhoto.value = "";
selectedPhotoFile = null;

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
  const mainContent = document.querySelector(".main-content");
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

  // 재방문 목록 날짜 글자색 변경
  document.querySelectorAll(".owner-list-date").forEach(function (date) {
    date.style.setProperty(
      "color",
      theme === "dark" ? "#ffffff" : "#000000",
      "important"
    );
  });

  localStorage.setItem("revisitTheme", theme);
}

  lightTheme.addEventListener("click", function () {
    setTheme("light");
  });

  darkTheme.addEventListener("click", function () {
    setTheme("dark");
  });

   // 글자 크기 적용 - 본문만 확대
  function updateFontSize() {
    fontSizeDisplay.textContent = fontSize + "%";
    mainContent.style.zoom = fontSize + "%";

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

  // 추가 화면: 입력된 항목은 연한 민트색으로 표시
  const addForm = document.getElementById("addForm");

  const addFields = addForm.querySelectorAll(
    "input:not([type='hidden']):not([type='submit']), select, textarea"
  );

  function updateRecordedField(field) {
    const hasValue =
      field.type === "file"
        ? field.files.length > 0
        : field.id === "visitDate"
          ? false
          : String(field.value || "").trim() !== "";

    field.style.setProperty(
      "background-color",
      hasValue ? "#DCEFE5" : "#FFFFFF",
      "important"
    );

    field.style.setProperty(
      "color",
      hasValue ? "#245B3D" : "#000000",
      "important"
    );
  }

  addFields.forEach(function (field) {
    field.addEventListener("input", function () {
      updateRecordedField(field);
    });

    field.addEventListener("change", function () {
      updateRecordedField(field);
    });

    updateRecordedField(field);
   });

});


// 사진찍기
function openCamera() {
  const photo = document.getElementById("ownerPhoto");

  photo.value = "";
  photo.accept = "image/*";
  photo.setAttribute("capture", "environment");

  photo.click();
}

// 파일 보관함
function openGallery() {
  const photo = document.getElementById("ownerPhoto");

  photo.value = "";
  photo.accept = "image/*";
  photo.removeAttribute("capture");

  photo.click();
}
