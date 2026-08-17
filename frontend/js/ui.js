function ligarMenu() {
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.querySelector(".topbar-nav");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", () => {
        const aberto = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!aberto));
        nav.classList.toggle("is-open", !aberto);
    });

    nav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            toggle.setAttribute("aria-expanded", "false");
            nav.classList.remove("is-open");
        });
    });
}

function ligarReveal() {
    const blocos = document.querySelectorAll(".section, .hero-tagline, .page-header, .events-hero, .about-grid, .contact-container");
    blocos.forEach((bloco) => bloco.classList.add("reveal"));

    if (!("IntersectionObserver" in window)) {
        blocos.forEach((bloco) => bloco.classList.add("is-inview"));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-inview");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    blocos.forEach((bloco) => observer.observe(bloco));
}

document.addEventListener("DOMContentLoaded", () => {
    ligarMenu();
    ligarReveal();
});
