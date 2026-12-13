(() => {
  const links = Array.from(document.querySelectorAll(".parts-nav__item"));
  const panels = Array.from(document.querySelectorAll(".parts-panel"));
  const shopLinks = Array.from(document.querySelectorAll(".shop-toggle__item"));
  const kits = document.getElementById("kits");
  const kitDetails = Array.from(document.querySelectorAll(".kit-detail"));
  const components = document.getElementById("components");

  const showSystem = (moveFocus) => {
    const target = document.getElementById(window.location.hash.slice(1));
    const previousKit = kitDetails.find((detail) => !detail.hidden);
    const targetKit = target && target.closest(".kit-detail");
    const targetPanel = target && target.closest(".parts-panel");
    const showComponents = target === components || Boolean(targetPanel);
    const selected = targetPanel || panels.find((panel) => !panel.hidden) || panels[0];

    kits.hidden = showComponents || Boolean(targetKit);
    components.hidden = !showComponents;
    kitDetails.forEach((detail) => {
      detail.hidden = detail !== targetKit;
    });
    shopLinks.forEach((link) => {
      const active = link.hash === (showComponents ? "#components" : "#kits");
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });

    panels.forEach((panel) => {
      const active = panel === selected;
      panel.hidden = !active;
      panel.classList.toggle("is-active", active);
    });
    links.forEach((link) => {
      const active = link.hash === "#" + selected.id;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });

    if (targetKit) {
      if (moveFocus) targetKit.querySelector(".kit-detail__title").focus({ preventScroll: true });
      targetKit.scrollIntoView({ block: "start" });
    } else if (moveFocus && previousKit && !showComponents) {
      kits.querySelector('a[href="#' + previousKit.id + '"]').focus({ preventScroll: true });
      kits.scrollIntoView({ block: "start" });
    } else if (target && selected.contains(target)) {
      if (moveFocus) {
        const heading = target.querySelector("[tabindex]") || selected.querySelector(".parts-panel__title");
        heading.focus({ preventScroll: true });
      }
      if (target !== selected) target.scrollIntoView({ block: "start" });
    }
  };

  [...shopLinks, ...links, ...document.querySelectorAll("a.shop-kit, .kit-detail__back")].forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (window.location.hash !== link.hash) {
        window.history.pushState(null, "", link.hash);
      }
      showSystem(link.matches("a.shop-kit, .kit-detail__back"));
    });
  });

  window.addEventListener("hashchange", () => showSystem(true));
  showSystem(false);

  document.querySelectorAll(".shop-gallery").forEach((gallery) => {
    const photo = gallery.querySelector(".shop-gallery__stage img");
    const thumbnails = Array.from(gallery.querySelectorAll(".shop-gallery__thumbnail"));
    const position = gallery.querySelector(".shop-gallery__position");
    let activeIndex = thumbnails.findIndex((button) => button.getAttribute("aria-pressed") === "true");

    const showPhoto = (index) => {
      activeIndex = (index + thumbnails.length) % thumbnails.length;
      const image = thumbnails[activeIndex].querySelector("img");
      photo.src = image.src;
      photo.alt = image.alt;
      thumbnails.forEach((thumbnail, i) => {
        thumbnail.setAttribute("aria-pressed", String(i === activeIndex));
      });
      if (position) position.textContent = "Photo " + (activeIndex + 1) + " of " + thumbnails.length;
    };

    thumbnails.forEach((button, index) => {
      button.addEventListener("click", () => showPhoto(index));
    });
    gallery.querySelectorAll("[data-gallery-step]").forEach((button) => {
      button.addEventListener("click", () => showPhoto(activeIndex + Number(button.dataset.galleryStep)));
    });
  });
})();
