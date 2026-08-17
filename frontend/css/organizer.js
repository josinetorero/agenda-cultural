// ===== CONTACTAR ORGANIZADOR =====
const API_URL = "http://localhost:1337/api";

async function contactOrganizer(data) {
    try {
        const response = await fetch(`${API_URL}/organizer-contacts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                data: {
                    nome: data.nome,
                    email: data.email,
                    mensagem: data.mensagem,
                    evento: data.eventId,
                    organizador: data.organizerId
                }
            })
        });
        return await response.json();
    } catch (error) {
        console.error('Erro ao contactar organizador:', error);
        throw error;
    }
}

// Inicializar formulário quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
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
                await contactOrganizer({
                    nome, email, mensagem, organizerId, eventId
                });
                resultado.textContent = '✅ Mensagem enviada com sucesso! O organizador será notificado.';
                resultado.style.color = '#69db7c';
                form.reset();
            } catch (error) {
                resultado.textContent = '❌ Erro ao enviar mensagem. Tente novamente.';
                resultado.style.color = '#ff6b6b';
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Enviar para Organizador';
            }
        });
    }
});