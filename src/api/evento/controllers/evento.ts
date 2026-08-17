import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::evento.evento', () => ({
  async update(ctx) {
    return ctx.forbidden(
      'A capacidade e a disponibilidade só podem ser alteradas pelo sistema de compras ou no painel de administração.'
    );
  },

  async delete(ctx) {
    return ctx.forbidden('Os eventos só podem ser geridos no painel de administração.');
  },
}));
