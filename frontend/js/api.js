const API_URL = "http://localhost:1337/api";
const TOKEN_KEY = "acm_jwt";
const USER_KEY = "acm_user";

function obterToken() {
    return localStorage.getItem(TOKEN_KEY);
}

function guardarSessao(jwt, user) {
    if (jwt) localStorage.setItem(TOKEN_KEY, jwt);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function limparSessao() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

function obterUtilizadorLocal() {
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function cabecalhos(autenticado = false) {
    const headers = { "Content-Type": "application/json" };
    if (autenticado) {
        const token = obterToken();
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }
    }
    return headers;
}

async function lerResposta(resposta) {
    const texto = await resposta.text();
    let json = null;
    if (texto) {
        try {
            json = JSON.parse(texto);
        } catch {
            json = null;
        }
    }

    if (!resposta.ok) {
        const mensagem =
            json?.error?.message ||
            json?.error?.name ||
            json?.message ||
            `Erro HTTP: ${resposta.status}`;
        const erro = new Error(mensagem);
        erro.status = resposta.status;
        erro.payload = json;
        throw erro;
    }

    return json;
}

async function obterEventos() {
    try {
        const resposta = await fetch(`${API_URL}/eventos?populate=*`);

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const resultado = await resposta.json();

        return resultado.data;

    } catch (erro) {
        console.error("Erro ao buscar eventos:", erro);
        return [];
    }
}

async function obterEvento(id) {
    if (!id && id !== 0) return null;

    try {
        const resposta = await fetch(`${API_URL}/eventos/${id}?populate=*`);
        if (resposta.ok) {
            const resultado = await resposta.json();
            return resultado.data || null;
        }
    } catch (erro) {
        console.error("Erro ao buscar evento:", erro);
    }

    const eventos = await obterEventos();
    return eventos.find((evento) =>
        String(evento.documentId) === String(id) || String(evento.id) === String(id)
    ) || null;
}

async function autenticar(identifier, password) {
    const resposta = await fetch(`${API_URL}/auth/local`, {
        method: "POST",
        headers: cabecalhos(),
        body: JSON.stringify({ identifier, password }),
    });
    return lerResposta(resposta);
}

async function registarUtilizador(username, email, password) {
    const resposta = await fetch(`${API_URL}/auth/local/register`, {
        method: "POST",
        headers: cabecalhos(),
        body: JSON.stringify({ username, email, password }),
    });
    return lerResposta(resposta);
}

async function obterUtilizadorAtual() {
    const resposta = await fetch(`${API_URL}/users/me`, {
        headers: cabecalhos(true),
    });
    return lerResposta(resposta);
}

async function comprarBilhetes(dados) {
    const resposta = await fetch(`${API_URL}/compras/comprar`, {
        method: "POST",
        headers: cabecalhos(true),
        body: JSON.stringify(dados),
    });
    return lerResposta(resposta);
}

async function cancelarCompra(codigo) {
    const resposta = await fetch(`${API_URL}/compras/cancelar`, {
        method: "POST",
        headers: cabecalhos(true),
        body: JSON.stringify({ codigo }),
    });
    return lerResposta(resposta);
}

async function obterMinhasCompras() {
    const resposta = await fetch(`${API_URL}/compras/minhas`, {
        headers: cabecalhos(true),
    });
    return lerResposta(resposta);
}

async function obterMeusBilhetes() {
    const resposta = await fetch(`${API_URL}/bilhetes/meus`, {
        headers: cabecalhos(true),
    });
    return lerResposta(resposta);
}

async function obterBilhete(identificador) {
    const resposta = await fetch(`${API_URL}/bilhetes/${identificador}`, {
        headers: cabecalhos(true),
    });
    return lerResposta(resposta);
}
