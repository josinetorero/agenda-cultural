import { factories } from '@strapi/strapi';

function responderErro(ctx: any, erro: any) {
  const estado = erro?.status || 400;
  return ctx.send({ error: { message: erro?.message || 'Erro ao processar o pedido.' } }, estado);
}

function exigirUtilizador(ctx: any) {
  const user = ctx.state.user;
  if (!user) {
    ctx.unauthorized('Inicie sessão para consultar os seus bilhetes.');
    return null;
  }
  return user;
}

export default factories.createCoreController('api::bilhete.bilhete', ({ strapi }) => ({
  async meus(ctx) {
    const user = exigirUtilizador(ctx);
    if (!user) return;

    try {
      const resultado = await strapi.service('api::compra.compra').meusBilhetes(user);
      ctx.body = { data: resultado };
    } catch (erro) {
      return responderErro(ctx, erro);
    }
  },

  async find(ctx) {
    const user = exigirUtilizador(ctx);
    if (!user) return;

    const resultado = await strapi.service('api::compra.compra').meusBilhetes(user);
    ctx.body = { data: resultado };
  },

  async findOne(ctx) {
    const user = exigirUtilizador(ctx);
    if (!user) return;

    const identificador = ctx.params.documentId || ctx.params.id;

    try {
      const resultado = await strapi
        .service('api::compra.compra')
        .obterBilheteDoUtilizador(user, String(identificador));
      ctx.body = { data: resultado };
    } catch (erro) {
      return responderErro(ctx, erro);
    }
  },

  async create(ctx) {
    return ctx.forbidden('Os bilhetes são gerados automaticamente na compra.');
  },

  async update(ctx) {
    return ctx.forbidden('Não é permitido alterar bilhetes por esta via.');
  },

  async delete(ctx) {
    return ctx.forbidden('Não é permitido eliminar bilhetes por esta via.');
  },
}));
