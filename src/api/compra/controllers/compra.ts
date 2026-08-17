import { factories } from '@strapi/strapi';

function responderErro(ctx: any, erro: any) {
  const estado = erro?.status || 400;
  return ctx.send({ error: { message: erro?.message || 'Erro ao processar o pedido.' } }, estado);
}

function exigirUtilizador(ctx: any) {
  const user = ctx.state.user;
  if (!user) {
    ctx.unauthorized('Inicie sessão para continuar.');
    return null;
  }
  return user;
}

export default factories.createCoreController('api::compra.compra', ({ strapi }) => ({
  async comprar(ctx) {
    const user = exigirUtilizador(ctx);
    if (!user) return;

    const corpo = JSON.parse(JSON.stringify(ctx.request.body || {}));
    const aninhado =
      corpo.data && typeof corpo.data === 'object' && !Array.isArray(corpo.data)
        ? corpo.data
        : {};

    const eventoId = aninhado.evento || aninhado.eventoId || corpo.evento || corpo.eventoId || corpo.documentId;
    const quantidade = aninhado.quantidade ?? corpo.quantidade;

    try {
      const resultado = await strapi.service('api::compra.compra').comprar(user, {
        eventoId,
        quantidade,
        metodoPagamento: aninhado.metodoPagamento || corpo.metodoPagamento,
        tipo: aninhado.tipo || aninhado.tipoBilhete || corpo.tipo || corpo.tipoBilhete,
        nomeComprador: aninhado.nome || aninhado.nomeComprador || corpo.nome || corpo.nomeComprador,
        emailComprador: aninhado.email || aninhado.emailComprador || corpo.email || corpo.emailComprador,
        telefoneComprador: aninhado.telefone || aninhado.telefoneComprador || corpo.telefone || corpo.telefoneComprador,
      });

      ctx.body = { data: resultado };
    } catch (erro) {
      return responderErro(ctx, erro);
    }
  },

  async cancelar(ctx) {
    const user = exigirUtilizador(ctx);
    if (!user) return;

    const corpo = ctx.request.body || {};
    const dados = corpo.data || corpo;
    const identificador =
      dados.codigo || dados.documentId || ctx.params.documentId || ctx.params.id;

    try {
      const resultado = await strapi.service('api::compra.compra').cancelar(user, String(identificador));
      ctx.body = { data: resultado };
    } catch (erro) {
      return responderErro(ctx, erro);
    }
  },

  async minhas(ctx) {
    const user = exigirUtilizador(ctx);
    if (!user) return;

    try {
      const resultado = await strapi.service('api::compra.compra').minhas(user);
      ctx.body = { data: resultado };
    } catch (erro) {
      return responderErro(ctx, erro);
    }
  },

  async find(ctx) {
    const user = exigirUtilizador(ctx);
    if (!user) return;

    const resultado = await strapi.service('api::compra.compra').minhas(user);
    ctx.body = { data: resultado };
  },

  async findOne(ctx) {
    const user = exigirUtilizador(ctx);
    if (!user) return;

    const identificador = ctx.params.documentId || ctx.params.id;
    const minhas = await strapi.service('api::compra.compra').minhas(user);
    const compra = minhas.find(
      (item: { documentId?: string; codigo?: string; id?: number }) =>
        String(item.documentId) === String(identificador) ||
        String(item.codigo) === String(identificador) ||
        String(item.id) === String(identificador)
    );

    if (!compra) {
      return ctx.forbidden('Acesso negado.');
    }

    ctx.body = { data: compra };
  },

  async create(ctx) {
    return ctx.forbidden('Utilize a operação de compra para adquirir bilhetes.');
  },

  async update(ctx) {
    return ctx.forbidden('Não é permitido alterar compras por esta via.');
  },

  async delete(ctx) {
    return ctx.forbidden('Não é permitido eliminar compras por esta via.');
  },
}));
