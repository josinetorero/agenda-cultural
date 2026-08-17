import type { Core } from '@strapi/strapi';

const acoesPublicas = [
  'api::evento.evento.find',
  'api::evento.evento.findOne',
  'api::categoria.categoria.find',
  'api::categoria.categoria.findOne',
  'api::local.local.find',
  'api::local.local.findOne',
  'api::organizador.organizador.find',
  'api::organizador.organizador.findOne',
  'api::contacto.contacto.create',
  'plugin::users-permissions.auth.callback',
  'plugin::users-permissions.auth.register',
  'plugin::users-permissions.auth.connect',
];

const acoesAutenticadas = [
  ...acoesPublicas,
  'api::compra.compra.comprar',
  'api::compra.compra.cancelar',
  'api::compra.compra.minhas',
  'api::compra.compra.find',
  'api::compra.compra.findOne',
  'api::bilhete.bilhete.meus',
  'api::bilhete.bilhete.find',
  'api::bilhete.bilhete.findOne',
  'plugin::users-permissions.user.me',
];

async function garantirPermissao(strapi: Core.Strapi, roleId: number, action: string) {
  const existente = await strapi.db.query('plugin::users-permissions.permission').findOne({
    where: { action, role: roleId },
  });

  if (existente) return;

  try {
    await strapi.db.query('plugin::users-permissions.permission').create({
      data: {
        action,
        role: roleId,
      },
    });
  } catch (erro) {
    strapi.log.warn(`Não foi possível criar a permissão ${action}: ${erro}`);
  }
}

async function configurarPermissoes(strapi: Core.Strapi) {
  const papelPublico = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: 'public' },
  });
  const papelAutenticado = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: 'authenticated' },
  });

  if (papelPublico) {
    for (const acao of acoesPublicas) {
      await garantirPermissao(strapi, papelPublico.id, acao);
    }
  }

  if (papelAutenticado) {
    for (const acao of acoesAutenticadas) {
      await garantirPermissao(strapi, papelAutenticado.id, acao);
    }
  }
}

async function inicializarDisponibilidade(strapi: Core.Strapi) {
  const eventos = await strapi.documents('api::evento.evento').findMany({
    status: 'published',
    limit: 100,
  });

  for (const evento of eventos) {
    if (evento.capacidade != null && evento.assentosDisponiveis != null) {
      continue;
    }

    const capacidade = evento.capacidade ?? 100;
    const assentosDisponiveis = evento.assentosDisponiveis ?? capacidade;

    await strapi.documents('api::evento.evento').update({
      documentId: evento.documentId,
      data: {
        capacidade,
        assentosDisponiveis,
      },
      status: 'published',
    });

    strapi.log.info(
      `Evento "${evento.titulo}" inicializado com capacidade ${capacidade} e ${assentosDisponiveis} lugares disponíveis.`
    );
  }
}

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    try {
      await configurarPermissoes(strapi);
    } catch (erro) {
      strapi.log.warn(`Não foi possível configurar permissões automaticamente: ${erro}`);
    }

    try {
      await inicializarDisponibilidade(strapi);
    } catch (erro) {
      strapi.log.warn(`Não foi possível inicializar a disponibilidade dos eventos: ${erro}`);
    }
  },
};
