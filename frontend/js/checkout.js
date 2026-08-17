function formatarPrecoCheckout(valor) {
    const n = Number(valor) || 0;
    return `${n.toLocaleString("pt-PT")} MT`;
}

function formatarDataLonga(data, hora) {
    if (!data) return "";
    const d = new Date(data);
    const dataTexto = d.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
    const horaTexto = hora ? hora.substring(0, 5) : "";
    return horaTexto ? `${dataTexto} · ${horaTexto}` : dataTexto;
}

async function iniciarCheckout() {
    const container = document.querySelector("#checkoutApp");
    if (!container) return;

    if (!estaAutenticado()) {
        irParaLogin(location.pathname.split("/").pop() + location.search);
        return;
    }

    const params = new URLSearchParams(location.search);
    const eventoId = params.get("evento");
    const quantidade = Math.max(1, Number(params.get("quantidade")) || 1);
    const tipo = params.get("tipo") || "Normal";
    const user = utilizadorAtual() || {};

    if (!eventoId) {
        container.innerHTML = `<div class="empty">Evento não identificado.</div>`;
        return;
    }

    const evento = await obterEvento(eventoId);
    if (!evento) {
        container.innerHTML = `<div class="empty">Evento não encontrado.</div>`;
        return;
    }

    const disponiveis = Number(evento.assentosDisponiveis);
    const esgotado = Number.isFinite(disponiveis) && disponiveis <= 0;
    const preco = Number(evento.preco) || 0;
    const total = preco * quantidade;

    if (esgotado) {
        container.innerHTML = `
            <section class="page-header">
                <h1>Esgotado</h1>
                <p>Este evento já não tem lugares disponíveis.</p>
                <a class="btn primary" href="evento.html?id=${evento.documentId || evento.id}">Voltar ao evento</a>
            </section>
        `;
        return;
    }

    if (Number.isFinite(disponiveis) && quantidade > disponiveis) {
        container.innerHTML = `
            <section class="page-header">
                <h1>Quantidade indisponível</h1>
                <p>Apenas ${disponiveis} lugares estão disponíveis.</p>
                <a class="btn primary" href="evento.html?id=${evento.documentId || evento.id}">Escolher outra quantidade</a>
            </section>
        `;
        return;
    }

    container.innerHTML = `
        <section class="page-header">
            <span class="eyebrow">CHECKOUT</span>
            <h1>Confirmar compra</h1>
            <p>O pagamento é simulado para fins académicos. Nenhum valor real será cobrado.</p>
        </section>
        <section class="section checkout-grid">
            <article class="checkout-card">
                <h2>Resumo</h2>
                <p><strong>Evento:</strong> ${evento.titulo}</p>
                <p><strong>Data:</strong> ${formatarDataLonga(evento.data, evento.hora)}</p>
                <p><strong>Local:</strong> ${evento.local?.nome || "Local não informado"}</p>
                <p><strong>Bilhete:</strong> ${tipo}</p>
                <p><strong>Quantidade:</strong> ${quantidade}</p>
                <p><strong>Preço unitário:</strong> ${formatarPrecoCheckout(preco)}</p>
                <p class="checkout-total"><strong>Total:</strong> ${formatarPrecoCheckout(total)}</p>
            </article>
            <form id="checkoutForm" class="checkout-card">
                <h2>Dados do comprador</h2>
                <div class="form-group">
                    <label for="nome">Nome</label>
                    <input id="nome" required value="${user.username || ""}">
                </div>
                <div class="form-group">
                    <label for="email">Email</label>
                    <input id="email" type="email" required value="${user.email || ""}">
                </div>
                <div class="form-group">
                    <label for="telefone">Telefone</label>
                    <input id="telefone" required placeholder="84 000 0000">
                </div>
                <h2>Método de pagamento</h2>
                <label class="pay-option"><input type="radio" name="metodo" value="M-Pesa" checked> M-Pesa</label>
                <label class="pay-option"><input type="radio" name="metodo" value="e-Mola"> e-Mola</label>
                <label class="pay-option"><input type="radio" name="metodo" value="Cartão"> Cartão</label>
                <button type="submit" class="btn primary" id="confirmPay">Confirmar pagamento</button>
                <p id="checkoutMessage" class="buy-message"></p>
            </form>
        </section>
    `;

    const form = document.querySelector("#checkoutForm");
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.querySelector("#confirmPay");
        const msg = document.querySelector("#checkoutMessage");
        btn.disabled = true;
        btn.textContent = "A processar...";
        msg.textContent = "";

        try {
            const resultado = await comprarBilhetes({
                evento: evento.documentId || evento.id,
                quantidade,
                tipo,
                metodoPagamento: form.metodo.value,
                nome: document.querySelector("#nome").value.trim(),
                email: document.querySelector("#email").value.trim(),
                telefone: document.querySelector("#telefone").value.trim(),
            });

            const compra = resultado.data || resultado;
            sessionStorage.setItem("acm_ultima_compra", JSON.stringify(compra));
            window.location.href = `compra-confirmada.html?codigo=${encodeURIComponent(compra.codigo)}`;
        } catch (erro) {
            msg.textContent = erro.message || "Não foi possível concluir a compra.";
            btn.disabled = false;
            btn.textContent = "Confirmar pagamento";
        }
    });
}

async function iniciarConfirmacao() {
    const container = document.querySelector("#confirmApp");
    if (!container) return;

    if (!estaAutenticado()) {
        irParaLogin("bilhetes.html");
        return;
    }

    const codigo = new URLSearchParams(location.search).get("codigo");
    let compra = null;

    try {
        const cache = sessionStorage.getItem("acm_ultima_compra");
        if (cache) compra = JSON.parse(cache);
    } catch {
        compra = null;
    }

    if (!compra || (codigo && compra.codigo !== codigo)) {
        try {
            const resultado = await obterMinhasCompras();
            const lista = resultado.data || [];
            compra = lista.find((item) => item.codigo === codigo) || lista[0] || null;
        } catch {
            compra = null;
        }
    }

    if (!compra) {
        container.innerHTML = `
            <section class="page-header">
                <h1>Compra não encontrada</h1>
                <a class="btn primary" href="bilhetes.html">Ver meus bilhetes</a>
            </section>
        `;
        return;
    }

    container.innerHTML = `
        <section class="page-header confirm-hero">
            <span class="eyebrow">PAGAMENTO SIMULADO</span>
            <h1>Compra confirmada!</h1>
            <p>A sua compra foi realizada com sucesso.</p>
        </section>
        <section class="section checkout-card confirm-card">
            <p><strong>Código:</strong> ${compra.codigo}</p>
            <p><strong>Evento:</strong> ${compra.evento?.titulo || "—"}</p>
            <p><strong>Quantidade:</strong> ${compra.quantidade}</p>
            <p><strong>Total:</strong> ${formatarPrecoCheckout(compra.valorTotal)}</p>
            <a class="btn primary" href="bilhetes.html">Ver meus bilhetes</a>
        </section>
    `;
}

document.addEventListener("DOMContentLoaded", () => {
    if (document.querySelector("#checkoutApp")) iniciarCheckout();
    if (document.querySelector("#confirmApp")) iniciarConfirmacao();
});
