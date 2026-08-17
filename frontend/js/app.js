let events = [];

function eventCard(event) {
    const data = new Date(event.data);
    const dataFormatada = data.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "short"
    });

    const horaFormatada = event.hora ? event.hora.substring(0, 5) : "";
    const isFree = event.preco === 0 || event.preco === "0" || event.gratuito === true;
    const assentos = event.assentos || Math.floor(Math.random() * 80) + 20;

    const imagem = event.imagem
        ? `http://localhost:1337${event.imagem.formats?.medium?.url || event.imagem.url}`
        : "";

    const categoria = event.categoria?.nome || "Evento";
    const local = event.local?.nome || "Local não informado";

    return `
        <article class="event-card">
            <a href="evento.html?id=${event.id}">
                <div class="event-image">
                    ${imagem ? `<img src="${imagem}" alt="${event.imagem?.alternativeText || event.titulo}">` 
                              : `<div class="event-placeholder">CULT</div>`}
                    <span class="event-date">${dataFormatada}</span>
                    ${isFree ? `<span class="event-free">GRATUITO</span>` : ''}
                </div>
                <div class="event-body">
                    <div class="event-category">${categoria}</div>
                    <h3>${event.titulo}</h3>
                    <div class="event-meta">🕐 ${horaFormatada}</div>
                    <div class="event-meta">📍 ${local}</div>
                    <div class="event-assentos">🪑 ${assentos} assentos disponíveis</div>
                </div>
            </a>
        </article>
    `;
}

// ===== FUNÇÃO: Verificar se evento é da semana =====
function isEventInWeek(eventDate) {
    const today = new Date();
    const event = new Date(eventDate);
    today.setHours(0, 0, 0, 0);
    event.setHours(0, 0, 0, 0);
    const diffTime = event.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 7;
}

// ===== FUNÇÃO: Normalizar texto (para filtros) =====
function normalizar(texto) {
    return (texto || "")
        .toString()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

// ===== RENDER: Home (Eventos da Semana) =====
function renderHome() {
    const container = document.querySelector("#weeklyEvents");
    if (container) {
        const weeklyEvents = events
            .filter(e => isEventInWeek(e.data))
            .slice(0, 3);
        container.innerHTML = weeklyEvents.map(eventCard).join("");
    }
}

// ===== RENDER: Lista de Eventos (com filtros) =====
function renderEvents(initialFilter = '') {
    const container = document.querySelector("#allEvents");
    if (!container) return;

    const searchInput = document.querySelector("#searchInput");
    const categoryFilter = document.querySelector("#categoryFilter");

    // Se veio da URL, selecionar o filtro
    if (initialFilter && categoryFilter) {
        const optionExists = Array.from(categoryFilter.options).some(
            opt => opt.value.toLowerCase() === initialFilter.toLowerCase()
        );
        if (optionExists) {
            categoryFilter.value = initialFilter;
        }
    }

    function atualizarEventos() {
        const termo = normalizar(searchInput?.value);
        const categoriaSelecionada = normalizar(categoryFilter?.value);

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

    // Event listeners
    if (searchInput) {
        searchInput.addEventListener("input", atualizarEventos);
    }
    if (categoryFilter) {
        categoryFilter.addEventListener("change", atualizarEventos);
    }

    // Render inicial
    atualizarEventos();
}

// ===== RENDER: Detalhes do Evento =====
function renderDetail() {
    const container = document.querySelector("#eventDetail");
    if (!container) return;

    const id = Number(new URLSearchParams(location.search).get("id"));
    const event = events.find(e => e.id === id);

    if (!event) {
        container.innerHTML = `
            <div class="empty">
                Evento não encontrado.
            </div>
        `;
        return;
    }

    // ===== SEO =====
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
        document.title = `${event.titulo} | CultAgenda`;
    }

    // ===== IMAGEM =====
    const imagem = event.imagem
        ? `http://localhost:1337${event.imagem.formats?.large?.url || event.imagem.url}`
        : "";

    // ===== CONTEÚDO =====
    const data = new Date(event.data);
    const dataFormatada = data.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
    const horaFormatada = event.hora ? event.hora.substring(0, 5) : "";

    const isFree = event.preco === 0 || event.preco === "0" || event.gratuito === true;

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
                <span class="info-pill">💰 ${isFree ? 'GRATUITO' : event.preco + ' MT'}</span>
                <span class="info-pill">📍 ${event.local?.nome || "Local não informado"}</span>
            </div>

            <p class="lead">${event.descricao}</p>

            <div class="organizer-box">
                <h3>Organizado por</h3>
                <p><strong>${event.organizador?.nome || "Não informado"}</strong></p>
                ${event.organizador?.contacto ? `<p>Contacto: ${event.organizador.contacto}</p>` : ""}
            </div>

            <a class="btn primary" href="#">Garantir ingresso</a>

            <!-- ===== FORMULÁRIO PARA ORGANIZADOR ===== -->
            <div class="organizer-contact-section">
                <h3>📩 Contactar Organizador</h3>
                <form id="organizerContactForm" class="organizer-form">
                    <input type="hidden" id="organizerId" value="${event.organizador?.id || ''}">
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

    // ===== INICIALIZAR FORMULÁRIO DO ORGANIZADOR =====
    setTimeout(() => {
        const form = document.getElementById('organizerContactForm');
        const resultado = document.getElementById('orgResultado');

        if (form) {
            form.addEventListener('submit', async function(e) {
                e.preventDefault();

                const nome = document.getElementById('orgNome').value.trim();
                const email = document.getElementById('orgEmail').value.trim();
                const mensagem = document.getElementById('orgMensagem').value.trim();
                const organizerId = document.getElementById('organizerId').value;
                const eventId = document.getElementById('eventId').value;

                if (!nome || !email || !mensagem) {
                    resultado.textContent = 'Preencha todos os campos.';
                    resultado.style.color = '#ff6b6b';
                    return;
                }

                const submitBtn = form.querySelector('button[type="submit"]');
                submitBtn.disabled = true;
                submitBtn.textContent = 'A enviar...';

                try {
                    const response = await fetch('http://localhost:1337/api/organizer-contacts', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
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
                        resultado.textContent = '✅ Mensagem enviada com sucesso! O organizador será notificado.';
                        resultado.style.color = '#69db7c';
                        form.reset();
                    } else {
                        resultado.textContent = '❌ Erro ao enviar mensagem. Tente novamente.';
                        resultado.style.color = '#ff6b6b';
                    }
                } catch (error) {
                    console.error('Erro:', error);
                    resultado.textContent = '❌ Erro de conexão. Tente novamente.';
                    resultado.style.color = '#ff6b6b';
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Enviar para Organizador';
                }
            });
        }
    }, 100);
}

// ===== INICIAR APLICAÇÃO =====
async function iniciarAplicacao() {
    events = await obterEventos();
    console.log("Eventos recebidos do Strapi:", events);

    renderHome();
    renderEvents(window.categoriaFromURL || '');
    renderDetail();
}

// ===== INICIAR =====
iniciarAplicacao();