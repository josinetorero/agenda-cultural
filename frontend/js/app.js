let events = [];

function eventCard(event) {

    const data = new Date(event.data);

    const dataFormatada = data.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "short"
    });

    const horaFormatada = event.hora
        ? event.hora.substring(0, 5)
        : "";

    const imagem = event.imagem
        ? `http://localhost:1337${event.imagem.formats?.medium?.url || event.imagem.url}`
        : "";

    const categoria = event.categoria?.nome || "Evento";

    const local = event.local?.nome || "Local não informado";

    return `
        <article class="event-card">

            <a href="evento.html?id=${event.id}">

                <div class="event-image">

                    ${
                        imagem
                        ? `
                            <img
                                src="${imagem}"
                                alt="${event.imagem?.alternativeText || event.titulo}"
                            >
                        `
                        : `
                            <div class="event-placeholder">
                                CULT
                            </div>
                        `
                    }

                    <span class="event-date">
                        ${dataFormatada}
                    </span>

                </div>

                <div class="event-body">

                    <div class="event-category">
                        ${categoria}
                    </div>

                    <h3>
                        ${event.titulo}
                    </h3>

                    <div class="event-meta">
                        🕐 ${horaFormatada}
                    </div>

                    <div class="event-meta">
                        📍 ${local}
                    </div>

                </div>

            </a>

        </article>
    `;
}

function renderHome(){
  const container = document.querySelector("#todayEvents");
  if(container) container.innerHTML = events.slice(0,3).map(eventCard).join("");
}

function renderEvents() {

    const container = document.querySelector("#allEvents");

    if (!container) {
        return;
    }

    const searchInput = document.querySelector("#searchInput");
    const categoryFilter = document.querySelector("#categoryFilter");

    function normalizar(texto) {
        return (texto || "")
            .toString()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    function atualizarEventos() {

        const termo = normalizar(searchInput?.value);

        const categoriaSelecionada =
            normalizar(categoryFilter?.value);

        const resultados = events.filter(event => {

            const titulo =
                normalizar(event.titulo);

            const descricao =
                normalizar(event.descricao);

            const categoria =
                normalizar(event.categoria?.nome);

            const local =
                normalizar(event.local?.nome);

            const cidade =
                normalizar(event.local?.cidade);

            const organizador =
                normalizar(event.organizador?.nome);

            // Pesquisa
            const correspondePesquisa =
                !termo ||
                titulo.includes(termo) ||
                descricao.includes(termo) ||
                categoria.includes(termo) ||
                local.includes(termo) ||
                cidade.includes(termo) ||
                organizador.includes(termo);

            // Categoria
            const correspondeCategoria =
                !categoriaSelecionada ||
                categoria === categoriaSelecionada;

            return (
                correspondePesquisa &&
                correspondeCategoria
            );
        });

        if (resultados.length === 0) {

            container.innerHTML = `
                <div class="empty">
                    Nenhum evento encontrado.
                </div>
            `;

            return;
        }

        container.innerHTML =
            resultados.map(eventCard).join("");
    }

    // Pesquisa enquanto escreve
    if (searchInput) {
        searchInput.addEventListener(
            "input",
            atualizarEventos
        );
    }

    // Filtro de categoria
    if (categoryFilter) {
        categoryFilter.addEventListener(
            "change",
            atualizarEventos
        );
    }

    // Mostrar eventos inicialmente
    atualizarEventos();
}


function renderDetail() {

    const container = document.querySelector("#eventDetail");

    if (!container) return;

    const id = Number(
        new URLSearchParams(location.search).get("id")
    );

    const event = events.find(e => e.id === id);

    if (!event) {
        container.innerHTML = `
            <div class="empty">
                Evento não encontrado.
            </div>
        `;
        return;
    }

    // =========================
    // SEO
    // =========================

    if (event.seo) {

        document.title =
            event.seo.metaTitle || event.titulo;

        const description =
            document.querySelector("#metaDescription");

        if (description && event.seo.metaDescription) {
            description.setAttribute(
                "content",
                event.seo.metaDescription
            );
        }

        const canonical =
            document.querySelector("#canonical");

        if (canonical && event.seo.canonicalURL) {
            canonical.setAttribute(
                "href",
                event.seo.canonicalURL
            );
        }

    } else {

        document.title =
            `${event.titulo} | CultAgenda`;

    }

    // =========================
    // IMAGEM
    // =========================

    const imagem = event.imagem
        ? `http://localhost:1337${event.imagem.formats?.large?.url || event.imagem.url}`
        : "";

    // =========================
    // CONTEÚDO
    // =========================

    const data = new Date(event.data);

    const dataFormatada =
        data.toLocaleDateString("pt-PT", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });

    const horaFormatada =
        event.hora
            ? event.hora.substring(0, 5)
            : "";

    container.innerHTML = `

        <div class="detail-hero">

            ${
                imagem
                ? `<img
                    src="${imagem}"
                    alt="${event.imagem?.alternativeText || event.titulo}"
                  >`
                : ""
            }

        </div>

        <article class="detail-content">

            <span class="eyebrow">
                ${event.estado || "Evento"}
            </span>

            <h1>
                ${event.titulo}
            </h1>

            <div class="info-row">

                <span class="info-pill">
                    🎵 ${event.categoria?.nome || "Evento"}
                </span>

                <span class="info-pill">
                    📅 ${dataFormatada}
                </span>

                <span class="info-pill">
                    🕐 ${horaFormatada}
                </span>

                <span class="info-pill">
                    💰 ${event.preco} MT
                </span>

                <span class="info-pill">
                    📍 ${event.local?.nome || "Local não informado"}
                </span>

            </div>

            <p class="lead">
                ${event.descricao}
            </p>

            <div class="organizer-box">

                <h3>Organizado por</h3>

                <p>
                    <strong>
                        ${event.organizador?.nome || "Não informado"}
                    </strong>
                </p>

                ${
                    event.organizador?.contacto
                    ? `
                        <p>
                            Contacto:
                            ${event.organizador.contacto}
                        </p>
                    `
                    : ""
                }

            </div>

            <a class="btn primary" href="#">
                Garantir ingresso
            </a>

        </article>
    `;
}


async function iniciarAplicacao() {

    events = await obterEventos();

    console.log(
        "Eventos recebidos do Strapi:",
        events
    );

    renderHome();
    renderEvents();
    renderDetail();
}

iniciarAplicacao();