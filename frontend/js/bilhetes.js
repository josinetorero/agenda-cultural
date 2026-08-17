function formatarDataBilhete(data, hora) {
    if (!data) return "";
    const d = new Date(data);
    const dataTexto = d.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).toUpperCase();
    const horaTexto = hora ? hora.substring(0, 5) : "";
    return horaTexto ? `${dataTexto} · ${horaTexto}` : dataTexto;
}

function estadoLabel(estado) {
    return (estado || "").toUpperCase();
}

function renderQr(container, texto) {
    if (!container || !texto || typeof QRCode === "undefined") return;
    container.innerHTML = "";
    new QRCode(container, {
        text: texto,
        width: 148,
        height: 148,
        correctLevel: QRCode.CorrectLevel.M,
    });
}

function htmlBilheteDigital(bilhete) {
    const evento = bilhete.evento || {};
    return `
        <article class="digital-ticket">
            <header>AGENDA CULTURAL MZ</header>
            <h2>${evento.titulo || "Evento"}</h2>
            <p>${formatarDataBilhete(evento.data, evento.hora)}</p>
            <p>${evento.local?.nome || "Local não informado"}</p>
            <p>Bilhete: ${(bilhete.tipo || "Normal").toUpperCase()}</p>
            <div class="qr-box" data-qr="${bilhete.qrCode || bilhete.codigo}"></div>
            <p>Bilhete: ${bilhete.codigo}</p>
            <p>Compra: ${bilhete.compra?.codigo || "—"}</p>
            <p>Estado: ${estadoLabel(bilhete.estado)}</p>
        </article>
    `;
}

async function iniciarBilhetes() {
    const container = document.querySelector("#ticketsApp");
    if (!container) return;

    if (!estaAutenticado()) {
        container.innerHTML = `
            <section class="page-header">
                <span class="eyebrow">MEUS BILHETES</span>
                <h1>Bilhetes</h1>
                <p>Inicie sessão para consultar os seus bilhetes.</p>
                <a class="btn primary" href="login.html?redirect=bilhetes.html">Iniciar sessão</a>
            </section>
        `;
        return;
    }

    container.innerHTML = `<section class="section"><p>A carregar os seus bilhetes...</p></section>`;

    try {
        const [bilhetesRes, comprasRes] = await Promise.all([
            obterMeusBilhetes(),
            obterMinhasCompras(),
        ]);
        const bilhetes = bilhetesRes.data || [];
        const compras = comprasRes.data || [];

        const listaBilhetes = bilhetes.length
            ? bilhetes.map((bilhete) => `
                <article class="ticket-list-card">
                    <div>
                        <h3>${bilhete.evento?.titulo || "Evento"}</h3>
                        <p>${formatarDataBilhete(bilhete.evento?.data, bilhete.evento?.hora)}</p>
                        <p>${bilhete.evento?.local?.nome || ""}</p>
                        <p>Bilhete: ${bilhete.tipo || "Normal"} · Estado: ${bilhete.estado || "válido"}</p>
                    </div>
                    <button class="btn primary" data-ver="${bilhete.documentId || bilhete.codigo}">Ver bilhete</button>
                </article>
            `).join("")
            : `<div class="empty">Ainda não tem bilhetes.</div>`;

        const listaCompras = compras.length
            ? compras.map((compra) => `
                <article class="ticket-list-card">
                    <div>
                        <h3>${compra.codigo}</h3>
                        <p>${compra.evento?.titulo || ""}</p>
                        <p>Quantidade: ${compra.quantidade} · Total: ${(Number(compra.valorTotal) || 0).toLocaleString("pt-PT")} MT</p>
                        <p>Estado: ${compra.estado}</p>
                    </div>
                    ${compra.estado === "paga" ? `<button class="btn" data-cancelar="${compra.codigo}">Cancelar compra</button>` : ""}
                </article>
            `).join("")
            : `<div class="empty">Ainda não tem compras.</div>`;

        container.innerHTML = `
            <section class="page-header">
                <span class="eyebrow">CONTA</span>
                <h1>Meus bilhetes</h1>
                <p>Consulte os seus bilhetes digitais e o histórico de compras.</p>
            </section>
            <section class="section">
                <div class="section-heading"><h2>Bilhetes</h2></div>
                <div class="ticket-list">${listaBilhetes}</div>
            </section>
            <section class="section">
                <div class="section-heading"><h2>Histórico de compras</h2></div>
                <div class="ticket-list">${listaCompras}</div>
            </section>
            <div id="ticketModal" class="ticket-modal hidden">
                <div class="ticket-modal-content">
                    <button type="button" class="ticket-close" id="closeTicket">Fechar</button>
                    <div id="ticketModalBody"></div>
                </div>
            </div>
        `;

        const modal = document.querySelector("#ticketModal");
        const modalBody = document.querySelector("#ticketModalBody");

        document.querySelectorAll("[data-ver]").forEach((botao) => {
            botao.addEventListener("click", () => {
                const id = botao.getAttribute("data-ver");
                const bilhete = bilhetes.find((item) =>
                    String(item.documentId) === String(id) || String(item.codigo) === String(id)
                );
                if (!bilhete) return;
                modalBody.innerHTML = htmlBilheteDigital(bilhete);
                modal.classList.remove("hidden");
                renderQr(modalBody.querySelector("[data-qr]"), bilhete.qrCode || bilhete.codigo);
            });
        });

        document.querySelector("#closeTicket")?.addEventListener("click", () => {
            modal.classList.add("hidden");
        });

        document.querySelectorAll("[data-cancelar]").forEach((botao) => {
            botao.addEventListener("click", async () => {
                const codigo = botao.getAttribute("data-cancelar");
                if (!confirm(`Cancelar a compra ${codigo}? Os lugares voltarão a ficar disponíveis.`)) return;
                botao.disabled = true;
                try {
                    await cancelarCompra(codigo);
                    await iniciarBilhetes();
                } catch (erro) {
                    alert(erro.message || "Não foi possível cancelar a compra.");
                    botao.disabled = false;
                }
            });
        });
    } catch (erro) {
        container.innerHTML = `
            <section class="page-header">
                <h1>Não foi possível carregar os bilhetes</h1>
                <p>${erro.message || "Tente novamente."}</p>
            </section>
        `;
    }
}

document.addEventListener("DOMContentLoaded", iniciarBilhetes);
