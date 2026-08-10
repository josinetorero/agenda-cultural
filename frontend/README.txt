CULTAGENDA - FRONTEND

Estrutura:
- index.html       -> Página inicial
- eventos.html     -> Lista de eventos
- evento.html      -> Detalhes + SEO dinâmico
- sobre.html       -> Sobre nós
- css/style.css    -> Estilos
- js/app.js        -> Eventos, filtros e lógica

COMO TESTAR:
1. Abre a pasta frontend no VS Code.
2. Usa Live Server (ou outro servidor local).
3. Abre index.html.
4. Clica nos cards para testar evento.html?id=1.

NOTA:
Os eventos atuais são dados de demonstração. A próxima etapa será
substituí-los pela API do Strapi, por exemplo:
http://localhost:1337/api/eventos?populate=*

Não alteres a estrutura agora. Primeiro vamos ligar o frontend ao Strapi.
