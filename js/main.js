/* OKNOLIT — интерфейс сайта без вымышленных цен и автосроков. */
(function () {
  "use strict";

  var $ = function (selector, root) {
    return (root || document).querySelector(selector);
  };
  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  var drawer = $("#drawer");
  var modal = $("#modal");
  var profileDialog = null;
  var drawerReturnFocus = null;
  var modalReturnFocus = null;
  var FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function trapFocus(container, event) {
    if (!container || event.key !== "Tab") return;
    var focusable = $$(FOCUSABLE_SELECTOR, container).filter(function (element) {
      return element.offsetParent !== null && element.getAttribute("aria-hidden") !== "true";
    });
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (!container.contains(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function syncBodyLock() {
    var drawerOpen = drawer && drawer.getAttribute("aria-hidden") === "false";
    var modalOpen = modal && modal.getAttribute("aria-hidden") === "false";
    var profileOpen = profileDialog && profileDialog.hasAttribute("open");
    var overlayOpen = drawerOpen || modalOpen || profileOpen;
    document.body.style.overflow = overlayOpen ? "hidden" : "";
    $$(".skip-link, .topbar, .header, main, .footer, .stickybar, .totop").forEach(function (element) {
      if (overlayOpen) element.setAttribute("inert", "");
      else element.removeAttribute("inert");
    });
  }

  function openDrawer(trigger) {
    if (!drawer) return;
    drawerReturnFocus = trigger || document.activeElement;
    drawer.removeAttribute("inert");
    drawer.setAttribute("aria-hidden", "false");
    $$(".js-open-drawer").forEach(function (button) {
      button.setAttribute("aria-expanded", "true");
    });
    syncBodyLock();
    var closeButton = $(".drawer__close", drawer);
    if (closeButton) closeButton.focus();
  }

  function closeDrawer(restoreFocus) {
    if (!drawer) return;
    drawer.setAttribute("aria-hidden", "true");
    drawer.setAttribute("inert", "");
    $$(".js-open-drawer").forEach(function (button) {
      button.setAttribute("aria-expanded", "false");
    });
    syncBodyLock();
    if (restoreFocus && drawerReturnFocus && typeof drawerReturnFocus.focus === "function") drawerReturnFocus.focus();
  }

  $$(".js-open-drawer").forEach(function (button) {
    button.setAttribute("aria-controls", "drawer");
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", function () { openDrawer(button); });
  });
  $$(".js-close-drawer").forEach(function (button) {
    button.addEventListener("click", function () { closeDrawer(true); });
  });
  $$(".drawer__panel a").forEach(function (link) {
    link.addEventListener("click", function () {
      if (link.getAttribute("href") !== "#request") closeDrawer(true);
    });
  });

  function resetModalMessage() {
    if (!modal) return;
    var message = $(".modal__ok", modal);
    var phone = $("input[type=tel]", modal);
    if (phone) phone.removeAttribute("aria-invalid");
    if (message) {
      message.hidden = true;
      message.textContent = "";
      message.classList.remove("is-error");
      message.removeAttribute("role");
    }
  }

  function openModal(trigger, titleText, estimateText, requestKind) {
    if (!modal) return;
    var openedFromDrawer = drawer && drawer.getAttribute("aria-hidden") === "false";
    modalReturnFocus = openedFromDrawer ? drawerReturnFocus : (trigger || document.activeElement);
    closeDrawer(false);
    var title = $("#modalTitle");
    var payload = $("#estimatePayload");
    var requestType = $("#requestTypePayload");
    var sourcePath = $("#sourcePathPayload");
    var estimateBox = $("#modalEstimate");
    var estimateOutput = $("#modalEstimateText");
    var intro = $("#modalIntro");
    if (title && titleText) title.textContent = titleText;
    if (intro) {
      intro.textContent = estimateText
        ? "Мы сохранили направление, с которого вы начали. При необходимости добавьте детали в комментарии."
        : "Оставьте номер телефона и при необходимости укажите удобное время или вопрос.";
    }
    if (payload) payload.value = estimateText || "";
    if (requestType) requestType.value = requestKind || (estimateText ? "estimate" : "callback");
    if (sourcePath) sourcePath.value = window.location.pathname;
    if (estimateBox && estimateOutput) {
      estimateOutput.textContent = estimateText || "";
      estimateBox.hidden = !estimateText;
    }
    resetModalMessage();
    modal.removeAttribute("inert");
    modal.setAttribute("aria-hidden", "false");
    syncBodyLock();
    var phone = $("input[type=tel]", modal);
    if (phone) window.setTimeout(function () { phone.focus(); }, 40);
  }

  function closeModal(restoreFocus) {
    if (!modal) return;
    modal.setAttribute("aria-hidden", "true");
    modal.setAttribute("inert", "");
    syncBodyLock();
    if (restoreFocus && modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
  }

  $$(".js-open-callback").forEach(function (button) {
    button.addEventListener("click", function () {
      var modalTitle = button.getAttribute("data-modal-title") || "Обсудить расчёт или замер";
      var context = button.getAttribute("data-estimate-context")
        || button.getAttribute("data-modal-title")
        || "Обратный звонок";
      openModal(button, modalTitle, "Направление: " + context, "callback");
    });
  });

  /* Расчёт с внутренних страниц открывается на месте и сохраняет контекст. */
  $$("a[href=\"#request\"]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      var main = $("#main-content");
      var context = link.getAttribute("data-estimate-context")
        || (main && main.getAttribute("data-estimate-context"))
        || ($("main h1") && $("main h1").textContent.trim())
        || document.title;
      openModal(link, "Подготовить расчёт", "Направление: " + context);
    });
  });
  $$(".js-close-modal").forEach(function (button) {
    button.addEventListener("click", function () { closeModal(true); });
  });

  /* Один доступный просмотрщик обслуживает все каталожные разрезы. */
  var profileReturnFocus = null;
  var profileScale = 1;
  var profileBaseWidth = 0;
  var profileBaseHeight = 0;

  function profileDialogIsOpen() {
    return !!(profileDialog && profileDialog.hasAttribute("open"));
  }

  function updateProfileScale() {
    if (!profileDialog || !profileBaseWidth || !profileBaseHeight) return;
    var image = $(".profile-dialog__viewport img", profileDialog);
    var scaleOutput = $(".profile-dialog__scale", profileDialog);
    var zoomOut = $("[data-profile-zoom-out]", profileDialog);
    var zoomIn = $("[data-profile-zoom-in]", profileDialog);
    if (!image) return;
    image.style.width = Math.round(profileBaseWidth * profileScale) + "px";
    image.style.height = Math.round(profileBaseHeight * profileScale) + "px";
    if (scaleOutput) scaleOutput.textContent = Math.round(profileScale * 100) + "%";
    if (zoomOut) zoomOut.disabled = profileScale <= 1;
    if (zoomIn) zoomIn.disabled = profileScale >= 2;
  }

  function fitProfileImage(resetScale) {
    if (!profileDialog) return;
    var viewport = $(".profile-dialog__viewport", profileDialog);
    var image = $(".profile-dialog__viewport img", profileDialog);
    if (!viewport || !image || !image.naturalWidth || !image.naturalHeight) return;
    var viewportStyle = window.getComputedStyle(viewport);
    var horizontalPadding = parseFloat(viewportStyle.paddingLeft) + parseFloat(viewportStyle.paddingRight);
    var verticalPadding = parseFloat(viewportStyle.paddingTop) + parseFloat(viewportStyle.paddingBottom);
    var availableWidth = Math.max(1, viewport.clientWidth - horizontalPadding);
    var availableHeight = Math.max(1, viewport.clientHeight - verticalPadding);
    var ratio = Math.min(availableWidth / image.naturalWidth, availableHeight / image.naturalHeight, 1);
    profileBaseWidth = image.naturalWidth * ratio;
    profileBaseHeight = image.naturalHeight * ratio;
    if (resetScale) profileScale = 1;
    updateProfileScale();
    if (resetScale) {
      viewport.scrollLeft = 0;
      viewport.scrollTop = 0;
    }
  }

  function finishProfileDialogClose(restoreFocus) {
    syncBodyLock();
    if (restoreFocus && profileReturnFocus && typeof profileReturnFocus.focus === "function") {
      profileReturnFocus.focus();
    }
  }

  function closeProfileDialog(restoreFocus) {
    if (!profileDialog || !profileDialogIsOpen()) return;
    profileDialog.dataset.restoreFocus = restoreFocus ? "true" : "false";
    if (typeof profileDialog.close === "function") profileDialog.close();
    else {
      profileDialog.removeAttribute("open");
      finishProfileDialogClose(restoreFocus);
    }
  }

  function ensureProfileDialog() {
    if (profileDialog) return profileDialog;
    profileDialog = document.createElement("dialog");
    profileDialog.className = "profile-dialog";
    profileDialog.id = "profile-dialog";
    profileDialog.setAttribute("aria-labelledby", "profile-dialog-title");
    profileDialog.setAttribute("aria-describedby", "profile-dialog-caption");
    profileDialog.innerHTML = ""
      + "<div class=\"profile-dialog__surface\">"
      + "<header class=\"profile-dialog__head\"><div><p>Технический разрез</p><h2 id=\"profile-dialog-title\"></h2></div>"
      + "<button class=\"profile-dialog__close\" type=\"button\" data-profile-close aria-label=\"Закрыть увеличенный разрез\">Закрыть</button></header>"
      + "<div class=\"profile-dialog__toolbar\" role=\"group\" aria-label=\"Масштаб изображения\">"
      + "<button type=\"button\" data-profile-zoom-out aria-label=\"Уменьшить изображение\">−</button>"
      + "<output class=\"profile-dialog__scale\" aria-live=\"polite\">100%</output>"
      + "<button type=\"button\" data-profile-zoom-in aria-label=\"Увеличить изображение\">+</button>"
      + "<button type=\"button\" data-profile-fit>По размеру</button></div>"
      + "<div class=\"profile-dialog__viewport\" tabindex=\"0\"><div class=\"profile-dialog__canvas\"></div></div>"
      + "<p class=\"profile-dialog__caption\" id=\"profile-dialog-caption\"></p></div>";
    document.body.appendChild(profileDialog);

    var closeButton = $("[data-profile-close]", profileDialog);
    var zoomOut = $("[data-profile-zoom-out]", profileDialog);
    var zoomIn = $("[data-profile-zoom-in]", profileDialog);
    var fitButton = $("[data-profile-fit]", profileDialog);

    closeButton.addEventListener("click", function () { closeProfileDialog(true); });
    zoomOut.addEventListener("click", function () {
      profileScale = Math.max(1, profileScale - .25);
      updateProfileScale();
    });
    zoomIn.addEventListener("click", function () {
      profileScale = Math.min(2, profileScale + .25);
      updateProfileScale();
    });
    fitButton.addEventListener("click", function () { fitProfileImage(true); });
    profileDialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeProfileDialog(true);
    });
    profileDialog.addEventListener("close", function () {
      var restoreFocus = profileDialog.dataset.restoreFocus !== "false";
      delete profileDialog.dataset.restoreFocus;
      finishProfileDialogClose(restoreFocus);
    });
    profileDialog.addEventListener("click", function (event) {
      if (event.target === profileDialog) closeProfileDialog(true);
    });
    window.addEventListener("resize", function () {
      if (profileDialogIsOpen()) fitProfileImage(false);
    });
    return profileDialog;
  }

  $$(".profile-zoom-button").forEach(function (button) {
    button.addEventListener("click", function () {
      var dialog = ensureProfileDialog();
      var title = $("#profile-dialog-title", dialog);
      var caption = $("#profile-dialog-caption", dialog);
      var canvas = $(".profile-dialog__canvas", dialog);
      var image = $("img", canvas);
      if (!image) {
        image = document.createElement("img");
        image.decoding = "async";
        image.addEventListener("load", function () { fitProfileImage(true); });
      }
      profileReturnFocus = button;
      profileScale = 1;
      profileBaseWidth = 0;
      profileBaseHeight = 0;
      title.textContent = button.getAttribute("data-profile-title") || "Технический разрез";
      caption.textContent = button.getAttribute("data-profile-caption") || "";
      image.alt = button.getAttribute("data-profile-alt") || title.textContent;
      image.src = button.getAttribute("data-profile-src");
      if (!image.parentNode) canvas.appendChild(image);
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      syncBodyLock();
      window.requestAnimationFrame(function () {
        if (image.complete) fitProfileImage(true);
        var closeButton = $("[data-profile-close]", dialog);
        if (closeButton) closeButton.focus();
      });
    });
  });
  if ($(".profile-zoom-button")) ensureProfileDialog();

  document.addEventListener("keydown", function (event) {
    var profileOpen = profileDialogIsOpen();
    var modalOpen = modal && modal.getAttribute("aria-hidden") === "false";
    var drawerOpen = drawer && drawer.getAttribute("aria-hidden") === "false";
    if (event.key === "Escape") {
      if (profileOpen) {
        event.preventDefault();
        closeProfileDialog(true);
      } else if (modalOpen) closeModal(true);
      else if (drawerOpen) closeDrawer(true);
      return;
    }
    if (profileOpen) trapFocus(profileDialog, event);
    else if (modalOpen) trapFocus(modal, event);
    else if (drawerOpen) trapFocus(drawer, event);
  });

  /* Локальный прототип намеренно не отправляет контактные данные. */
  function getFormMessage(form) {
    var message = form.parentElement && $(".modal__ok", form.parentElement);
    if (!message) {
      message = form.nextElementSibling && form.nextElementSibling.classList.contains("form-status")
        ? form.nextElementSibling
        : null;
    }
    if (!message) {
      message = document.createElement("p");
      message.className = "form-status";
      form.insertAdjacentElement("afterend", message);
    }
    message.setAttribute("tabindex", "-1");
    return message;
  }

  $$(".js-lead-form").forEach(function (form, formIndex) {
    var phone = $("input[type=tel]", form);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var digits = phone ? phone.value.replace(/\D/g, "") : "";
      var message = getFormMessage(form);
      message.id = message.id || "form-status-" + (formIndex + 1);
      if (phone) phone.setAttribute("aria-describedby", message.id);
      if (digits.length !== 12 || digits.indexOf("375") !== 0) {
        if (phone) {
          phone.setAttribute("aria-invalid", "true");
          phone.focus();
        }
        message.classList.add("is-error");
        message.setAttribute("role", "alert");
        message.textContent = "Проверьте номер телефона: нужны код страны и номер целиком.";
        message.hidden = false;
        return;
      }
      if (phone) phone.removeAttribute("aria-invalid");
      if (message) {
        message.classList.remove("is-error");
        message.setAttribute("role", "status");
        message.innerHTML = 'Локальная версия не отправляет данные. Позвоните по номеру <a href="tel:+375297757575">+375 (29) 7-75-75-75</a>.';
        message.hidden = false;
        message.focus();
      }
    });
  });

  $$("input[type=tel]").forEach(function (input) {
    input.addEventListener("focus", function () {
      if (!input.value) input.value = "+375 ";
    });
    input.addEventListener("input", function () {
      input.removeAttribute("aria-invalid");
      var form = input.closest("form");
      var message = form && (form.parentElement && $(".modal__ok", form.parentElement));
      if (!message && form && form.nextElementSibling && form.nextElementSibling.classList.contains("form-status")) {
        message = form.nextElementSibling;
      }
      if (message && message.classList.contains("is-error")) message.hidden = true;
    });
  });

  $$(".crumbs").forEach(function (breadcrumbs) {
    breadcrumbs.setAttribute("aria-label", "Хлебные крошки");
  });

  var estimateForm = $("#quickEstimate");
  var estimateSummary = $("#estimateSummary");
  var estimateHint = $("#estimateHint");
  var lastEstimate = "";

  function updateEstimate() {
    if (!estimateForm || !estimateSummary || !estimateHint) return;
    var data = new FormData(estimateForm);
    var place = data.get("place") || "Объект не выбран";
    var priorities = data.getAll("priority");
    var priority = priorities.length ? priorities.join(", ") : "Требования не отмечены";
    var width = String(data.get("width") || "").trim();
    var height = String(data.get("height") || "").trim();
    var widthInput = $('input[name="width"]', estimateForm);
    var heightInput = $('input[name="height"]', estimateForm);
    if (widthInput) widthInput.setCustomValidity(height && !width ? "Укажите ширину или очистите высоту." : "");
    if (heightInput) heightInput.setCustomValidity(width && !height ? "Укажите высоту или очистите ширину." : "");
    var size = width && height ? " · " + width + " × " + height + " мм" : "";
    lastEstimate = place + " · " + String(priority).toLowerCase() + size;
    estimateSummary.textContent = lastEstimate;
    estimateHint.textContent = width && height
      ? "Для точной сметы останется уточнить количество створок, способы открывания и перечень монтажных работ."
      : "Добавьте примерные размеры сейчас или передайте их специалисту после замера.";
  }

  if (estimateForm) {
    estimateForm.addEventListener("submit", function (event) { event.preventDefault(); });
    estimateForm.addEventListener("change", updateEstimate);
    estimateForm.addEventListener("input", updateEstimate);
    updateEstimate();
  }

  $$(".js-transfer-estimate").forEach(function (button) {
    button.addEventListener("click", function () {
      if (estimateForm && !estimateForm.checkValidity()) {
        estimateForm.reportValidity();
        return;
      }
      openModal(button, "Передать параметры для расчёта", lastEstimate);
    });
  });

  $$(".m-faq details").forEach(function (details) {
    details.addEventListener("toggle", function () {
      if (!details.open) return;
      $$(".m-faq details").forEach(function (other) {
        if (other !== details) other.open = false;
      });
    });
  });

  var currentPath = location.pathname;
  var currentProfileFamily = null;
  ["/catalog/brusbox/", "/catalog/veka/"].some(function (familyPath) {
    if (currentPath.indexOf(familyPath) === 0 && currentPath !== familyPath) {
      currentProfileFamily = familyPath;
      return true;
    }
    return false;
  });

  $$(".nav a, .drawer__nav a").forEach(function (link) {
    if (link.hash) return;
    if (link.pathname === currentPath) {
      link.setAttribute("aria-current", "page");
    } else if (currentPath.indexOf("/catalog/") === 0 && link.pathname === "/catalog/") {
      link.setAttribute("aria-current", "location");
    } else if (currentProfileFamily && link.pathname === currentProfileFamily) {
      link.setAttribute("aria-current", "location");
    }
  });

  /* В закрытой desktop-навигации сохраняем видимым родительский раздел. */
  $$(".nav__item.has-drop").forEach(function (item) {
    var currentChild = $(".drop a[aria-current]", item);
    var parentLink = item.firstElementChild;
    if (currentChild && parentLink && parentLink.matches("a")) {
      parentLink.setAttribute("aria-current", "location");
    }
  });

  /* В подвале отмечаем только точное совпадение страницы, без family location. */
  $$(".footer a").forEach(function (link) {
    if (!link.hash && link.pathname === currentPath) {
      link.setAttribute("aria-current", "page");
    }
  });

  /* Не дублируем действия hero: мобильная панель появляется только после него. */
  var stickybar = $(".stickybar");
  var stickyAnchor = $(".m-hero, .page-hero");
  if (stickybar && stickyAnchor) {
    var stickyStop = $(".section--cta");
    stickybar.classList.add("is-observed");
    var hasScrolledAfterHash = window.scrollY > 1;
    var updateStickybar = function () {
      var headerElement = $("#header");
      var headerBottom = headerElement ? headerElement.getBoundingClientRect().bottom : 0;
      var scrollPaddingTop = parseFloat(window.getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      var topBoundary = Math.max(headerBottom, scrollPaddingTop);
      var isAtTop = window.scrollY <= 1;
      var hasInternalHash = window.location.hash.length > 1;
      if (!isAtTop) hasScrolledAfterHash = true;
      var heroIsAboveViewport = stickyAnchor.getBoundingClientRect().bottom <= topBoundary + 1;
      var stopRect = stickyStop ? stickyStop.getBoundingClientRect() : null;
      var stopIsVisible = stopRect
        ? stopRect.top < window.innerHeight - stickybar.getBoundingClientRect().height && stopRect.bottom > topBoundary
        : false;
      var shouldShow = (heroIsAboveViewport || hasInternalHash) && !stopIsVisible;
      if (isAtTop && hasScrolledAfterHash) shouldShow = false;
      stickybar.classList.toggle("is-ready", shouldShow);
    };
    if ("IntersectionObserver" in window) {
      var stickyObserver = new IntersectionObserver(updateStickybar, { threshold: 0 });
      stickyObserver.observe(stickyAnchor);
      if (stickyStop) stickyObserver.observe(stickyStop);
    }
    window.addEventListener("scroll", updateStickybar, { passive: true });
    window.addEventListener("resize", updateStickybar);
    window.addEventListener("load", updateStickybar);
    window.addEventListener("pageshow", updateStickybar);
    window.addEventListener("hashchange", function () {
      hasScrolledAfterHash = false;
      updateStickybar();
    });
    $$('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function () {
        var targetId = link.getAttribute("href").slice(1);
        if (!targetId || !document.getElementById(targetId)) return;
        hasScrolledAfterHash = false;
        stickybar.classList.add("is-ready");
      });
    });
    updateStickybar();
  }

  var toTop = $("#totop");
  var header = $("#header");
  if (toTop || header) {
    var scrollFrame = 0;
    var handleScroll = function () {
      if (toTop) toTop.classList.toggle("is-visible", window.scrollY > 700);
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", function () {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(function () {
        handleScroll();
        scrollFrame = 0;
      });
    }, { passive: true });
    handleScroll();
  }
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
})();
