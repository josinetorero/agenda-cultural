const contactForm = document.getElementById("contactForm");
const resultado = document.getElementById("resultado");
const submitButton = document.getElementById("submitButton");
const agendaCulturalEmail = "agenda@cultagenda.co.mz";

if (!contactForm || !resultado || !submitButton) {
  console.warn("Formulário de contacto não encontrado nesta página.");
} else {
  contactForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("email").value.trim();
    const assunto = document.getElementById("assunto").value.trim();
    const mensagem = document.getElementById("mensagem").value.trim();

    if (!nome || !email || !assunto || !mensagem) {
      resultado.textContent = "Preencha todos os campos.";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "A enviar...";

    const dados = {
      data: {
        Nome: nome,
        Email: email,
        Assunto: assunto,
        Mensagem: mensagem,
      },
    };

    try {
      const resposta = await fetch("http://localhost:1337/api/contactos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dados),
      });

      if (resposta.ok) {
        resultado.textContent = `Mensagem enviada com sucesso para ${agendaCulturalEmail}. Obrigado pelo contacto.`;
        contactForm.reset();
      } else {
        const erro = await resposta.json();
        console.error("Erro do Strapi:", erro);
        resultado.textContent = "Não foi possível enviar a mensagem.";
      }
    } catch (erro) {
      console.error("Erro de conexão:", erro);
      resultado.textContent = "Erro ao conectar com o servidor Strapi.";
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Enviar mensagem";
    }
  });
}
