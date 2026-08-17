export default {
  routes: [
    {
      method: 'GET',
      path: '/bilhetes/meus',
      handler: 'bilhete.meus',
      config: {
        policies: [],
        middlewares: [],
      },
    },
  ],
};
