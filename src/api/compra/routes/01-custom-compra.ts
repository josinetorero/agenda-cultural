export default {
  routes: [
    {
      method: 'POST',
      path: '/compras/comprar',
      handler: 'compra.comprar',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/compras/cancelar',
      handler: 'compra.cancelar',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'GET',
      path: '/compras/minhas',
      handler: 'compra.minhas',
      config: {
        policies: [],
        middlewares: [],
      },
    },
  ],
};
