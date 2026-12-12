/* =====================================
   재방문 앱 기본 스크립트
===================================== */

document.addEventListener("DOMContentLoaded", function () {

  /* ---------------------------------
     화면 요소
  --------------------------------- */

  const settingsButton =
    document.getElementById("settingsButton");

  const settingsPanel =
    document.getElementById("settingsPanel");

  const addNavButton =
    document.getElementById("addNavButton");

  const revisitNavButton =
    document.getElementById("revisitNavButton");

  const recordsNavButton =
    document.getElementById("recordsNavButton");


  /* ---------------------------------
     화면 전환
  --------------------------------- */

  const pages = {
    add: document.getElementById("pageAdd"),
    revisit: document.getElementById("pageRevisit"),
    records: document.getElementById("pageRecords")
  };

  const navButtons = {
    add: addNavButton,
    revisit: revisitNavButton,
    records: recordsNavButton
  };


  function showPage(pageName) {

    Object.keys(pages).forEach(function (name) {

      pages[name].hidden = name !== pageName;

      pages[name].classList.toggle(
        "active",
        name === pageName
      );

      navButtons[name].classList.toggle(
        "active",
        name === pageName
      );

      if (name === pageName) {
        navButtons[name].setAttribute(
          "aria-current",
          "page"
        );
      } else {
        navButtons[name].removeAttribute(
          "aria-current"
        );
      }

    });

    document.querySelector(".main-content").scrollTop = 0;

    settingsPanel.hidden = true;

    settingsButton.setAttribute(
      "aria-expanded",
      "false"
    );

  }


  /* ---------------------------------
     하단 메뉴 버튼
  --------------------------------- */

  addNavButton.addEventListener("click", function () {
    showPage("add");
  });

  revisitNavButton.addEventListener("click", function () {
    showPage("revisit");
  });

  recordsNavButton.addEventListener("click", function () {
    showPage("records");
  });


  /* ---------------------------------
     설정 버튼
  --------------------------------- */

  settingsButton.addEventListener("click", function () {

    const isHidden = settingsPanel.hidden;

    settingsPanel.hidden = !isHidden;

    settingsButton.setAttribute(
      "aria-expanded",
      String(isHidden)
    );

  });


  /* ---------------------------------
     초기 화면 설정
  --------------------------------- */

  showPage("revisit");

});
