let events = [];

function identificadorEvento(event) {
    return event.documentId || event.id;
}

function formatarPreco(valor) {
    const n = Number(valor);
    if (!Number.isFinite(n) || n === 0) return "GRATUITO";
    return `${n.toLocaleString("pt-PT")} MT`;
}

function obterDisponiveis(event) {
    if (event.assentosDisponiveis === null || event.assentosDisponiveis === undefined || event.assentosDisponiveis === "") {
        return null;
    }
    const n = Number(event.assentosDisponiveis);
    return Number.isFinite(n) ? n : null;
}

function eventoEsgotado(event) {
    const disponiveis = obterDisponiveis(event);
    return disponiveis !== null && disponiveis <= 0;
}

function urlImagem(imagem, formato) {
    if (!imagem) return "";
    const preferida = formato ? imagem.formats?.[formato]?.url : null;
    return `http://localhost:1337${preferida || imagem.url}`;
}

function eventCard(event) {
    const data = new Date(event.data);
    const dataFormatada = data.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "short"
    });

    const horaFormatada = event.hora ? event.hora.substring(0, 5) : "";
    const isFree = event.preco === 0 || event.preco === "0" || event.gratuito === true;
    const disponiveis = obterDisponiveis(event);
    const esgotado = eventoEsgotado(event);
    const imagem = urlImagem(event.imagem, "medium");
    const categoria = event.categoria?.nome || "Evento";
    const local = event.local?.nome || "Local não informado";
    const id = identificadorEvento(event);

    let disponibilidadeHtml = "";
    if (esgotado) {
        disponibilidadeHtml = `<div class="event-assentos esgotado">ESGOTADO</div>`;
    } else if (disponiveis !== null) {
        disponibilidadeHtml = `<div class="event-assentos">🪑 ${disponiveis} lugares disponíveis</div>`;
    }

    return `
        <article class="event-card">
            <a href="evento.html?id=${id}">
                <div class="event-image">
                    ${imagem ? `<img src="${imagem}" alt="${event.imagem?.alternativeText || event.titulo}">`
                              : `<div class="event-placeholder">CULT</div>`}
                    <span class="event-date">${dataFormatada}</span>
                    ${esgotado ? `<span class="event-soldout">ESGOTADO</span>` : (isFree ? `<span class="event-free">GRATUITO</span>` : "")}
                </div>
                <div class="event-body">
                    <div class="event-category">${categoria}</div>
                    <h3>${event.titulo}</h3>
                    <div class="event-meta">🕐 ${horaFormatada}</div>
                    <div class="event-meta">📍 ${local}</div>
                    <div class="event-meta event-price">${formatarPreco(event.preco)}</div>
                    ${disponibilidadeHtml}
                    <span class="btn primary btn-card">Ver detalhes</span>
                </div>
            </a>
        </article>
    `;
}

function isEventInWeek(eventDate) {
    const today = new Date();
    const event = new Date(eventDate);
    today.setHours(0, 0, 0, 0);
    event.setHours(0, 0, 0, 0);
    const diffTime = event.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 7;
}

function isUpcoming(eventDate) {
    const today = new Date();
    const event = new Date(eventDate);
    today.setHours(0, 0, 0, 0);
    event.setHours(0, 0, 0, 0);
    return event.getTime() >= today.getTime();
}

function normalizar(texto) {
    return (texto || "")
        .toString()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function renderHome() {
    const weekly = document.querySelector("#weeklyEvents");
    if (weekly) {
        const weeklyEvents = events
            .filter(e => isEventInWeek(e.data))
            .slice(0, 3);
        weekly.innerHTML = weeklyEvents.length
            ? weeklyEvents.map(eventCard).join("")
            : `<div class="empty">Não há eventos nesta semana.</div>`;
    }

    const upcoming = document.querySelector("#upcomingEvents");
    if (upcoming) {
        const proximos = events
            .filter(e => isUpcoming(e.data))
            .slice(0, 4);
        upcoming.innerHTML = proximos.length
            ? proximos.map(eventCard).join("")
            : `<div class="empty">Não há próximos eventos publicados.</div>`;
    }

    const featured = document.querySelector("#featuredEvents");
    if (featured) {
        featured.innerHTML = events.slice(0, 3).map(eventCard).join("");
    }
}

function sincronizarChips(valor) {
    document.querySelectorAll(".category-chips .chip").forEach((chip) => {
        const ativo = normalizar(chip.getAttribute("data-categoria") || "") === normalizar(valor || "");
        chip.classList.toggle("active", ativo);
    });
}

function renderEvents(initialFilter = "") {
    const container = document.querySelector("#allEvents");
    if (!container) return;

    const searchInput = document.querySelector("#searchInput");
    const categoryFilter = document.querySelector("#categoryFilter");

    if (initialFilter && categoryFilter) {
        const optionExists = Array.from(categoryFilter.options).some(
            opt => opt.value.toLowerCase() === initialFilter.toLowerCase()
        );
        if (optionExists) {
            categoryFilter.value = initialFilter;
        } else {
            const match = Array.from(categoryFilter.options).find(
                opt => normalizar(opt.value) === normalizar(initialFilter)
            );
            if (match) categoryFilter.value = match.value;
        }
    }

    function atualizarEventos() {
        const termo = normalizar(searchInput?.value);
        const categoriaSelecionada = normalizar(categoryFilter?.value);
        sincronizarChips(categoryFilter?.value);

        const resultados = events.filter(event => {
            const titulo = normalizar(event.titulo);
            const descricao = normalizar(event.descricao);
            const categoria = normalizar(event.categoria?.nome);
            const local = normalizar(event.local?.nome);
            const cidade = normalizar(event.local?.cidade);
            const organizador = normalizar(event.organizador?.nome);

            const correspondePesquisa = !termo ||
                titulo.includes(termo) ||
                descricao.includes(termo) ||
                categoria.includes(termo) ||
                local.includes(termo) ||
                cidade.includes(termo) ||
                organizador.includes(termo);

            const correspondeCategoria = !categoriaSelecionada ||
                categoria === categoriaSelecionada;

            return correspondePesquisa && correspondeCategoria;
        });

        if (resultados.length === 0) {
            container.innerHTML = `<div class="empty">Nenhum evento encontrado.</div>`;
            return;
        }

        container.innerHTML = resultados.map(eventCard).join("");
    }

    if (searchInput) {
        searchInput.addEventListener("input", atualizarEventos);
    }
    if (categoryFilter) {
        categoryFilter.addEventListener("change", atualizarEventos);
    }

    document.querySelectorAll(".category-chips .chip").forEach((chip) => {
        chip.addEventListener("click", () => {
            if (categoryFilter) {
                categoryFilter.value = chip.getAttribute("data-categoria") || "";
            }
            atualizarEventos();
        });
    });

    atualizarEventos();
}

function ligarCompra(event) {
    const menos = document.querySelector("#qtyMinus");
    const mais = document.querySelector("#qtyPlus");
    const input = document.querySelector("#qtyInput");
    const totalEl = document.querySelector("#ticketTotal");
    const btn = document.querySelector("#buyButton");
    const aviso = document.querySelector("#buyMessage");
    const tipoSelect = document.querySelector("#ticketType");

    if (!input || !btn) return;

    const disponiveis = obterDisponiveis(event) || 0;
    const preco = Number(event.preco) || 0;
    const max = Math.max(disponiveis, 0);

    function atualizarTotal() {
        let qtd = Number(input.value) || 1;
        if (qtd < 1) qtd = 1;
        if (max > 0 && qtd > max) qtd = max;
        input.value = qtd;
        if (totalEl) totalEl.textContent = formatarPreco(preco * qtd);
    }

    if (menos) {
        menos.addEventListener("click", () => {
            input.value = Math.max(1, (Number(input.value) || 1) - 1);
            atualizarTotal();
        });
    }

    if (mais) {
        mais.addEventListener("click", () => {
            input.value = Math.min(max || 1, (Number(input.value) || 1) + 1);
            atualizarTotal();
        });
    }

    input.addEventListener("change", atualizarTotal);
    atualizarTotal();

    btn.addEventListener("click", (e) => {
        e.preventDefault();
        if (eventoEsgotado(event) || max <= 0) return;

        const quantidade = Number(input.value) || 1;
        const tipo = tipoSelect ? tipoSelect.value : "Normal";
        const destino = `checkout.html?evento=${encodeURIComponent(identificadorEvento(event))}&quantidade=${quantidade}&tipo=${encodeURIComponent(tipo)}`;

        if (typeof estaAutenticado === "function" && !estaAutenticado()) {
            window.location.href = `login.html?redirect=${encodeURIComponent(destino)}`;
            return;
        }

        window.location.href = destino;
    });

    if (aviso && typeof estaAutenticado === "function" && !estaAutenticado()) {
        aviso.textContent = "Para finalizar a compra, inicie sessão.";
    }
}

function renderDetail() {
    const container = document.querySelector("#eventDetail");
    if (!container) return;

    const idParam = new URLSearchParams(location.search).get("id");
    const event = events.find(e =>
        String(e.documentId) === String(idParam) || String(e.id) === String(idParam)
    );

    if (!event) {
        container.innerHTML = `
            <div class="empty">
                Evento não encontrado.
            </div>
        `;
        return;
    }

    if (event.seo) {
        document.title = event.seo.metaTitle || event.titulo;
        const description = document.querySelector("#metaDescription");
        if (description && event.seo.metaDescription) {
            description.setAttribute("content", event.seo.metaDescription);
        }
        const canonical = document.querySelector("#canonical");
        if (canonical && event.seo.canonicalURL) {
            canonical.setAttribute("href", event.seo.canonicalURL);
        }
    } else {
        document.title = `${event.titulo} | Agenda Cultural MZ`;
    }

    const imagem = urlImagem(event.imagem, "large");
    const data = new Date(event.data);
    const dataFormatada = data.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
    const dataCurta = data.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).toUpperCase();
    const horaFormatada = event.hora ? event.hora.substring(0, 5) : "";
    const isFree = event.preco === 0 || event.preco === "0" || event.gratuito === true;
    const disponiveis = obterDisponiveis(event);
    const esgotado = eventoEsgotado(event);
    const capacidade = event.capacidade != null ? event.capacidade : "—";

    let disponibilidadeTexto = "A confirmar";
    if (esgotado) disponibilidadeTexto = "ESGOTADO";
    else if (disponiveis !== null) disponibilidadeTexto = String(disponiveis);

    const botaoCompra = esgotado
        ? `<button class="btn primary" id="buyButton" disabled>Comprar bilhetes</button>`
        : `<button class="btn primary" id="buyButton">Comprar bilhetes</button>`;

    container.innerHTML = `
        <div class="detail-hero">
            ${imagem ? `<img src="${imagem}" alt="${event.imagem?.alternativeText || event.titulo}">` : ""}
        </div>

        <article class="detail-content">
            <span class="eyebrow">${event.estado || "Evento"}</span>
            <h1>${event.titulo}</h1>

            <div class="info-row">
                <span class="info-pill">🎵 ${event.categoria?.nome || "Evento"}</span>
                <span class="info-pill">📅 ${dataFormatada}</span>
                <span class="info-pill">🕐 ${horaFormatada}</span>
                <span class="info-pill">💰 ${isFree ? "GRATUITO" : formatarPreco(event.preco)}</span>
                <span class="info-pill">📍 ${event.local?.nome || "Local não informado"}</span>
            </div>

            <p class="lead">${event.descricao || ""}</p>

            <div class="organizer-box">
                <h3>Organizado por</h3>
                <p><strong>${event.organizador?.nome || "Não informado"}</strong></p>
                ${event.organizador?.contacto ? `<p>Contacto: ${event.organizador.contacto}</p>` : ""}
            </div>

            <section class="ticket-box">
                <h3>Bilhetes</h3>
                <p class="ticket-when">${dataCurta}${horaFormatada ? ` · ${horaFormatada}` : ""}</p>
                <p class="ticket-venue">${event.local?.nome || "Local não informado"}</p>
                <p>Categoria: ${event.categoria?.nome || "Evento"}</p>

                <label class="ticket-label" for="ticketType">Tipo de bilhete</label>
                <select id="ticketType">
                    <option value="Normal" selected>Normal — ${formatarPreco(event.preco)}</option>
                    <option value="VIP">VIP — ${formatarPreco(event.preco)}</option>
                    <option value="Premium">Premium — ${formatarPreco(event.preco)}</option>
                </select>

                <p class="ticket-availability ${esgotado ? "esgotado" : ""}">
                    Lugares disponíveis: <strong>${disponibilidadeTexto}</strong>
                    ${event.capacidade != null ? `<span class="muted"> / capacidade ${capacidade}</span>` : ""}
                </p>

                ${esgotado ? "" : `
                <div class="qty-row">
                    <span>Quantidade:</span>
                    <button type="button" id="qtyMinus" class="qty-btn">−</button>
                    <input id="qtyInput" type="number" min="1" max="${disponiveis || 1}" value="1">
                    <button type="button" id="qtyPlus" class="qty-btn">+</button>
                </div>
                <p class="ticket-total">Total: <strong id="ticketTotal">${formatarPreco(event.preco)}</strong></p>
                `}

                ${botaoCompra}
                <p id="buyMessage" class="buy-message"></p>
            </section>

            <div class="organizer-contact-section">
                <h3>📩 Contactar Organizador</h3>
                <form id="organizerContactForm" class="organizer-form">
                    <input type="hidden" id="organizerId" value="${event.organizador?.id || ""}">
                    <input type="hidden" id="eventId" value="${event.id}">

                    <div class="form-group">
                        <label for="orgNome">Seu Nome</label>
                        <input type="text" id="orgNome" placeholder="Digite seu nome" required>
                    </div>
                    <div class="form-group">
                        <label for="orgEmail">Seu Email</label>
                        <input type="email" id="orgEmail" placeholder="Digite seu email" required>
                    </div>
                    <div class="form-group">
                        <label for="orgMensagem">Mensagem</label>
                        <textarea id="orgMensagem" rows="4" placeholder="Escreva sua mensagem para o organizador..." required></textarea>
                    </div>
                    <button type="submit" class="btn primary">Enviar para Organizador</button>
                    <p id="orgResultado" aria-live="polite"></p>
                </form>
            </div>
        </article>
    `;

    ligarCompra(event);

    setTimeout(() => {
        const form = document.getElementById("organizerContactForm");
        const resultado = document.getElementById("orgResultado");

        if (form) {
            form.addEventListener("submit", async function(e) {
                e.preventDefault();

                const nome = document.getElementById("orgNome").value.trim();
                const email = document.getElementById("orgEmail").value.trim();
                const mensagem = document.getElementById("orgMensagem").value.trim();
                const organizerId = document.getElementById("organizerId").value;
                const eventId = document.getElementById("eventId").value;

                if (!nome || !email || !mensagem) {
                    resultado.textContent = "Preencha todos os campos.";
                    resultado.style.color = "#ff6b6b";
                    return;
                }

                const submitBtn = form.querySelector('button[type="submit"]');
                submitBtn.disabled = true;
                submitBtn.textContent = "A enviar...";

                const organizerEmail = "organizador@cultagenda.co.mz";

                try {
                    const response = await fetch("http://localhost:1337/api/organizer-contacts", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            data: {
                                nome: nome,
                                email: email,
                                mensagem: mensagem,
                                evento: eventId,
                                organizador: organizerId
                            }
                        })
                    });

                    if (response.ok) {
                        resultado.textContent = `✅ Mensagem enviada com sucesso para ${organizerEmail}! O organizador será notificado.`;
                        resultado.style.color = "#69db7c";
                        form.reset();
                    } else {
                        resultado.textContent = "❌ Erro ao enviar mensagem. Tente novamente.";
                        resultado.style.color = "#ff6b6b";
                    }
                } catch (error) {
                    console.error("Erro:", error);
                    resultado.textContent = "❌ Erro de conexão. Tente novamente.";
                    resultado.style.color = "#ff6b6b";
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.textContent = "Enviar para Organizador";
                }
            });
        }
    }, 100);
}

async function iniciarAplicacao() {
    events = await obterEventos();
    console.log("Eventos recebidos do Strapi:", events);

    renderHome();
    renderEvents(window.categoriaFromURL || "");
    renderDetail();
}

iniciarAplicacao();
