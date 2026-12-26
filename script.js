(function () {
  "use strict";

  const cfg = window.PORTFOLIO_CONFIG || {};
  const hasClient = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  const db = hasClient
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey)
    : null;

  const LIMITS = {
    text: 2000,
    brand: 40,
    seoTitle: 120,
    seoDesc: 300,
    email: 160,
    projects: 80,
    skills: 30,
    stack: 40,
  };

  const EMPTY = {
    brand_name: "علامتك",
    hero_eyebrow: "أضف نبذة قصيرة من لوحة التحكم",
    hero_title_1: "عنوانك هنا",
    hero_title_2: "يُضاف من اللوحة",
    hero_lead: "اكتب وصفًا مختصرًا لعملك أو خدمتك من لوحة التحكم.",
    stat_1_label: "تسمية أولى",
    stat_1_number: "٠",
    stat_2_label: "تسمية ثانية",
    stat_2_number: "٠",
    stat_3_label: "تسمية ثالثة",
    stat_3_number: "٠",
    work_title: "أعمالك هنا",
    work_desc: "اكتب كلمة عن مشاريعك من لوحة التحكم.",
    about_title_1: "تعرّف عليّ",
    about_title_2: "قريبًا",
    about_body_1: "سيظهر هنا نبذتك الشخصية بعد إضافتها من لوحة التحكم.",
    about_body_2: "يمكنك إضافة فقرة ثانية لمزيد من التفاصيل.",
    about_note: "ملاحظة أو شعارك الشخصي.",
    skills_title: "مهاراتي",
    skills_desc: "أضف مهاراتك ونسب إتقانها من لوحة التحكم.",
    cta_title: "لديك فكرة؟",
    cta_accent: "لنصنعها حقيقية.",
  };

  const DEMO_PROJECTS = [
    {
      title: "منصة تعليمية",
      description: "مثال على مشروع سيظهر بعد ربط لوحة التحكم.",
      category: "web",
      tag: "موقع · تجريبي",
      image_url: "https://images.unsplash.com/photo-1559028012-481c04fa702d?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "هوية بصرية",
      description: "صور تجريبية لتوضيح شكل المعرض.",
      category: "brand",
      tag: "هوية · تجريبي",
      image_url: "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "تطبيق هاتف",
      description: "استبدل هذه المشاريع من تبويب المشاريع في اللوحة.",
      category: "app",
      tag: "تطبيق · تجريبي",
      image_url: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=1000&q=80",
    },
  ];

  const BOUND_KEYS = Object.keys(EMPTY);
  const SIZE_CLASSES = [
    "card--wide",
    "card--small",
    "card--third",
    "card--two-thirds",
    "card--half",
    "card--half",
  ];

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function clampText(value, max) {
    return String(value === undefined || value === null ? "" : value).trim().slice(0, max || LIMITS.text);
  }

  function toArabicDigits(value) {
    return String(value).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  }

  function parseJson(value, fallback) {
    if (Array.isArray(value)) return value;
    if (typeof value !== "string" || !value.trim()) return fallback;
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeAccent(value) {
    const candidate = clampText(value, 32);
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(candidate) ? candidate : null;
  }

  function safeImageUrl(value) {
    const candidate = clampText(value, 2000);
    if (/^https:\/\/[^\s<>]{1,1999}$/i.test(candidate)) return candidate;
    if (/^assets\/[A-Za-z0-9._/-]+$/.test(candidate) && !candidate.includes("..")) return candidate;
    return "assets/placeholder.svg";
  }

  function safeEmail(value) {
    const candidate = clampText(value, LIMITS.email);
    return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(candidate) ? candidate : null;
  }

  function setText(key, rawValue) {
    const value = clampText(rawValue, key === "brand_name" ? LIMITS.brand : LIMITS.text);
    const nodes = document.querySelectorAll(`[data-bind="${key}"]`);
    nodes.forEach((node) => {
      node.textContent = value || EMPTY[key] || "يُضاف من لوحة التحكم";
      node.classList.toggle("is-empty", !value);
    });
  }

  function renderSkills(list) {
    const grid = document.getElementById("skillsGrid");
    if (!grid) return;
    grid.replaceChildren();

    const items = list.length
      ? list.slice(0, LIMITS.skills)
      : [{ name: "", level: 0 }, { name: "", level: 0 }, { name: "", level: 0 }, { name: "", level: 0 }];

    items.forEach((item) => {
      const level = Math.max(0, Math.min(100, Number(item.level) || 0));
      const name = clampText(item.name, 120);
      const skill = make("div", `skill${name ? "" : " skill--empty"}`);
      skill.style.setProperty("--level", `${level}%`);

      const top = make("div", "skill__top");
      top.append(
        make("span", "", name || "أضف مهارة من لوحة التحكم"),
        make("strong", "", `${toArabicDigits(level)}٪`)
      );

      const bar = make("div", "bar");
      bar.append(make("i"));
      skill.append(top, bar);
      grid.append(skill);
    });
  }

  function renderStack(list) {
    const stack = document.getElementById("stackList");
    if (!stack) return;
    stack.replaceChildren();
    const items = list.length ? list.slice(0, LIMITS.stack) : ["أضف تقنياتك من لوحة التحكم"];
    stack.classList.toggle("stack--empty", !list.length);
    items.forEach((item) => stack.append(make("span", "", clampText(item, 60))));
  }

  function applyContent(data) {
    BOUND_KEYS.forEach((key) => setText(key, data[key]));

    const brand = clampText(data.brand_name, LIMITS.brand) || EMPTY.brand_name;
    document.querySelectorAll('.brand__mark [data-bind="brand_name"]').forEach((node) => {
      node.textContent = brand.charAt(0) || "ع";
    });

    const accent = safeAccent(data.accent_color);
    if (accent) document.documentElement.style.setProperty("--accent", accent);

    document.title = clampText(data.seo_title, LIMITS.seoTitle) || "معرض أعمال";
    const meta = document.getElementById("metaDescription");
    if (meta) meta.content = clampText(data.seo_description, LIMITS.seoDesc) || "معرض أعمال مصمّم بواجهة قابلة للتحكم.";

    const email = safeEmail(data.contact_email);
    document.querySelectorAll(".js-contact-link").forEach((link) => {
      link.href = email ? `mailto:${email}` : "#";
    });

    renderSkills(parseJson(data.skills, []));
    renderStack(parseJson(data.stack, []));
  }

  function initTilt() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    document.querySelectorAll(".card__inner:not([data-tilt])").forEach((inner) => {
      inner.setAttribute("data-tilt", "");
      inner.addEventListener("pointermove", (event) => {
        const rect = inner.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        inner.style.setProperty("--ry", `${x * 6}deg`);
        inner.style.setProperty("--rx", `${-y * 6}deg`);
      });
      inner.addEventListener("pointerleave", () => {
        inner.style.setProperty("--rx", "0deg");
        inner.style.setProperty("--ry", "0deg");
      });
    });
  }

  function renderProjects(projects) {
    const grid = document.getElementById("workGrid");
    if (!grid) return;
    grid.replaceChildren();

    const visibleProjects = projects.slice(0, LIMITS.projects);
    const count = document.getElementById("filterCount");
    if (count) count.textContent = toArabicDigits(visibleProjects.length);

    if (!visibleProjects.length) {
      const empty = make("div", "card--empty");
      empty.append(
        make("strong", "", "لا توجد مشاريع بعد"),
        make("span", "", "أضف أول مشروع من لوحة التحكم في /admin/")
      );
      grid.append(empty);
      observeReveals(grid);
      return;
    }

    visibleProjects.forEach((project, index) => {
      const title = clampText(project.title, 120);
      const card = make("article", `card ${SIZE_CLASSES[index % SIZE_CLASSES.length]} reveal`);
      card.dataset.category = ["web", "brand", "app"].includes(project.category) ? project.category : "web";
      card.style.setProperty("--d", `${Math.min(index * 0.05, 0.25)}s`);

      const inner = make("div", "card__inner");
      const link = make("a", "card__link");
      link.href = "#";
      link.setAttribute("aria-label", `عرض مشروع ${title || "بدون عنوان"}`);

      const media = make("div", "card__media");
      const img = make("img");
      img.src = safeImageUrl(project.image_url);
      img.alt = title || "صورة المشروع";
      img.loading = "lazy";
      img.addEventListener("error", () => {
        if (!img.src.endsWith("/assets/placeholder.svg")) img.src = "assets/placeholder.svg";
      });
      media.append(img, make("span", "card__tag", clampText(project.tag, 60) || "مشروع"));

      const body = make("div", "card__body");
      const text = make("div");
      text.append(
        make("h3", "", title || "مشروع بدون عنوان"),
        make("p", "", clampText(project.description, 500) || "لا يوجد وصف بعد.")
      );
      body.append(text, make("span", "card__arrow", "↗"));

      link.append(media, body);
      inner.append(link);
      card.append(inner);
      grid.append(card);
    });

    initTilt();
    observeReveals(grid);
  }

  /* Reveal on scroll */
  let revealObserver = null;
  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
  }

  function observeReveals(root) {
    const scope = root || document;
    scope.querySelectorAll('.reveal:not(.is-visible):not([data-observed])').forEach((node) => {
      node.setAttribute("data-observed", "");
      if (revealObserver) revealObserver.observe(node);
      else node.classList.add("is-visible");
    });
  }

  const skillsSection = document.querySelector(".skills");
  if (skillsSection) {
    if ("IntersectionObserver" in window) {
      const skillsObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              skillsSection.classList.add("is-visible");
              observer.disconnect();
            }
          });
        },
        { threshold: 0.2 }
      );
      skillsObserver.observe(skillsSection);
    } else {
      skillsSection.classList.add("is-visible");
    }
  }

  /* Header / menu */
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  document.getElementById("year").textContent = new Date().getFullYear();

  const toggle = document.getElementById("menuToggle");
  const menu = document.getElementById("mobileMenu");

  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
  }

  toggle.addEventListener("click", () => setMenu(menu.hidden));
  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 980 && !menu.hidden) setMenu(false);
  });

  /* Filters */
  document.querySelector(".filters").addEventListener("click", (event) => {
    const button = event.target.closest(".filter");
    if (!button) return;
    const value = button.dataset.filter;

    document.querySelectorAll(".filter").forEach((filter) => {
      const active = filter === button;
      filter.classList.toggle("is-active", active);
      filter.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll(".card:not(.card--empty)").forEach((card) => {
      card.hidden = value !== "all" && card.dataset.category !== value;
    });
  });

  /* Custom cursor */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const dot = document.getElementById("cursorDot");
    let mouseX = 0;
    let mouseY = 0;
    let frame = null;

    window.addEventListener(
      "pointermove",
      (event) => {
        mouseX = event.clientX;
        mouseY = event.clientY;
        if (!frame) {
          frame = requestAnimationFrame(() => {
            dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
            frame = null;
          });
        }
      },
      { passive: true }
    );

    document.addEventListener("pointerover", (event) => {
      if (event.target.closest("a, button")) dot.classList.add("is-hover");
    });
    document.addEventListener("pointerout", (event) => {
      if (event.target.closest("a, button")) dot.classList.remove("is-hover");
    });
  }

  /* Load data */
  async function fetchData() {
    if (!db) {
      applyContent({});
      renderProjects(DEMO_PROJECTS);
      observeReveals();
      return;
    }

    try {
      const [contentRes, projectsRes] = await Promise.all([
        db.from("site_content").select("*").eq("id", 1).maybeSingle(),
        db.from("projects").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: true }),
      ]);

      applyContent(contentRes.data || {});
      renderProjects(projectsRes.error ? [] : projectsRes.data || []);
    } catch (error) {
      console.warn("تعذّر تحميل بيانات Supabase:", error);
      applyContent({});
      renderProjects([]);
    }

    observeReveals();
  }

  observeReveals();
  fetchData();
})();
