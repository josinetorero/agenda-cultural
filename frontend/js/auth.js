function estaAutenticado() {
    return Boolean(obterToken());
}

function utilizadorAtual() {
    return obterUtilizadorLocal();
}

function destinoAposLogin() {
    const params = new URLSearchParams(location.search);
    return params.get("redirect") || "bilhetes.html";
}

function irParaLogin(destino) {
    const redirect = destino || (location.pathname.split("/").pop() + location.search);
    window.location.href = `login.html?redirect=${encodeURIComponent(redirect)}`;
}

function terminarSessao(event) {
    if (event) event.preventDefault();
    limparSessao();
    window.location.href = "index.html";
}

function renderAuthArea() {
    const area = document.querySelector("#authArea");
    if (!area) return;

    const user = utilizadorAtual();
    if (estaAutenticado() && user) {
        area.innerHTML = `
            <span class="auth-user">${user.username || user.email || "Conta"}</span>
            <a href="#" id="logoutLink">Terminar sessão</a>
        `;
        const logout = document.querySelector("#logoutLink");
        if (logout) logout.addEventListener("click", terminarSessao);
        return;
    }

    area.innerHTML = `<a href="login.html">Entrar</a>`;
}

function exigirAutenticacao() {
    if (!estaAutenticado()) {
        irParaLogin();
        return false;
    }
    return true;
}

async function iniciarSessao(identifier, password) {
    const resultado = await autenticar(identifier, password);
    const jwt = resultado.jwt || resultado.accessToken;
    const user = resultado.user;
    if (!jwt || !user) {
        throw new Error("Não foi possível iniciar sessão. Verifique as credenciais.");
    }
    guardarSessao(jwt, user);
    return user;
}

async function criarConta(username, email, password) {
    const resultado = await registarUtilizador(username, email, password);
    const jwt = resultado.jwt || resultado.accessToken;
    const user = resultado.user;
    if (!jwt || !user) {
        throw new Error("Conta criada, mas a sessão não foi iniciada. Tente entrar.");
    }
    guardarSessao(jwt, user);
    return user;
}

async function ligarFormularioLogin() {
    const form = document.querySelector("#loginForm");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const mensagem = document.querySelector("#authMessage");
        const botao = form.querySelector('button[type="submit"]');
        botao.disabled = true;
        mensagem.textContent = "";

        try {
            await iniciarSessao(
                document.querySelector("#identifier").value.trim(),
                document.querySelector("#password").value
            );
            window.location.href = destinoAposLogin();
        } catch (erro) {
            mensagem.textContent = erro.message || "Não foi possível iniciar sessão.";
            botao.disabled = false;
        }
    });
}

async function ligarFormularioRegisto() {
    const form = document.querySelector("#registerForm");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const mensagem = document.querySelector("#authMessage");
        const botao = form.querySelector('button[type="submit"]');
        const password = document.querySelector("#password").value;
        const confirmar = document.querySelector("#confirmPassword").value;

        if (password !== confirmar) {
            mensagem.textContent = "As palavras-passe não coincidem.";
            return;
        }

        botao.disabled = true;
        mensagem.textContent = "";

        try {
            const nome = document.querySelector("#username").value.trim();
            const email = document.querySelector("#email").value.trim();
            await criarConta(nome, email, password);
            window.location.href = destinoAposLogin();
        } catch (erro) {
            mensagem.textContent = erro.message || "Não foi possível criar a conta.";
            botao.disabled = false;
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    renderAuthArea();
    ligarFormularioLogin();
    ligarFormularioRegisto();

    const redirect = new URLSearchParams(location.search).get("redirect");
    if (redirect) {
        document.querySelectorAll('a[href="registo.html"], a[href="login.html"]').forEach((link) => {
            const destino = link.getAttribute("href");
            link.setAttribute("href", `${destino}?redirect=${encodeURIComponent(redirect)}`);
        });
    }
});
