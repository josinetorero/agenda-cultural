const API_URL = "http://localhost:1337/api";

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