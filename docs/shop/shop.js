(() => {
  const links = Array.from(document.querySelectorAll(".parts-nav__item"));
  const panels = Array.from(document.querySelectorAll(".parts-panel"));
  const shopLinks = Array.from(document.querySelectorAll(".shop-toggle__item"));
  const kits = document.getElementById("kits");
  const kitDialogs = Array.from(document.querySelectorAll(".kit-modal"));
  const components = document.getElementById("components");

  const showSystem = (moveFocus) => {
    const target = document.getElementById(window.location.hash.slice(1));
    const previousKit = kitDialogs.find((dialog) => dialog.open);
    const targetKit = target && target.closest(".kit-modal");
    const targetPanel = target && target.closest(".parts-panel");
    const showComponents = target === components || Boolean(targetPanel);
    const selected = targetPanel || panels.find((panel) => !panel.hidden) || panels[0];

    kits.hidden = showComponents;
    components.hidden = !showComponents;
    document.documentElement.classList.toggle("has-kit-modal", Boolean(targetKit));
    kitDialogs.forEach((dialog) => {
      if (dialog === targetKit) {
        if (!dialog.open) {
          dialog.showModal();
          dialog.querySelector(".kit-modal__description").scrollTop = 0;
        }
      } else if (dialog.open) {
        dialog.close();
      }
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

    if (moveFocus && previousKit && !targetKit && !showComponents) {
      kits.querySelector('a[href="#' + previousKit.id + '"]').focus({ preventScroll: true });
    } else if (target && selected.contains(target)) {
      if (moveFocus) {
        const heading = target.querySelector("[tabindex]") || selected.querySelector(".parts-panel__title");
        heading.focus({ preventScroll: true });
      }
      if (target !== selected) target.scrollIntoView({ block: "start" });
    }
  };

  [...shopLinks, ...links, ...document.querySelectorAll("a.shop-kit")].forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (window.location.hash !== link.hash) {
        const target = document.getElementById(link.hash.slice(1));
        const opensKit = target && target.closest(".kit-modal");
        window.history.pushState(opensKit ? { kitModal: true } : null, "", link.hash);
      }
      showSystem(link.matches("a.shop-kit"));
    });
  });

  const closeKit = () => {
    if (window.history.state && window.history.state.kitModal) {
      window.history.back();
    } else {
      window.history.replaceState(null, "", "#kits");
      showSystem(true);
    }
  };

  kitDialogs.forEach((dialog) => {
    dialog.querySelector(".kit-modal__close").addEventListener("click", closeKit);
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeKit();
    });
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) {
        closeKit();
      }
    });
  });

  window.addEventListener("hashchange", () => showSystem(true));
  showSystem(false);

  document.querySelectorAll(".shop-gallery").forEach((gallery) => {
    const photo = gallery.querySelector(".shop-gallery__stage img");
    const thumbnails = Array.from(gallery.querySelectorAll(".shop-gallery__thumbnail"));

    thumbnails.forEach((button) => {
      button.addEventListener("click", () => {
        const image = button.querySelector("img");
        photo.src = image.src;
        photo.alt = image.alt;
        thumbnails.forEach((thumbnail) => {
          thumbnail.setAttribute("aria-pressed", String(thumbnail === button));
        });
      });
    });
  });
})();
