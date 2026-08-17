import { factories } from '@strapi/strapi';
import type { Core } from '@strapi/strapi';

type TipoBilhete = 'Normal' | 'VIP' | 'Premium';
type MetodoPagamento = 'M-Pesa' | 'e-Mola' | 'Cartão';

type DadosCompra = {
  eventoId: string | number;
  quantidade: number;
  metodoPagamento?: MetodoPagamento;
  tipo?: TipoBilhete;
  nomeComprador?: string;
  emailComprador?: string;
  telefoneComprador?: string;
};

function erroNegocio(mensagem: string, estado = 400) {
  const erro = new Error(mensagem) as Error & { status: number };
  erro.status = estado;
  return erro;
}

function eventoJaOcorreu(evento: { data?: unknown; hora?: unknown } | null) {
  if (!evento?.data) return false;

  const [ano, mes, dia] = String(evento.data).split('-').map(Number);
  let horas = 23;
  let minutos = 59;

  if (evento.hora) {
    const partes = String(evento.hora).split(':');
    horas = Number(partes[0]) || 0;
    minutos = Number(partes[1]) || 0;
  }

  const quando = new Date(ano, (mes || 1) - 1, dia || 1, horas, minutos);
  return quando.getTime() < Date.now();
}

function idDoUtilizador(entidade: { utilizador?: { id?: number } | number } | null, userId: number) {
  const rel = entidade?.utilizador;
  const dono = typeof rel === 'object' ? rel?.id : rel;
  return Number(dono) === Number(userId);
}

function serializarEvento(evento: Record<string, any> | null) {
  if (!evento) return null;
  return {
    id: evento.id,
    documentId: evento.documentId,
    titulo: evento.titulo,
    data: evento.data,
    hora: evento.hora,
    preco: evento.preco,
    capacidade: evento.capacidade,
    assentosDisponiveis: evento.assentosDisponiveis,
    estado: evento.estado,
    local: evento.local
      ? {
          id: evento.local.id,
          nome: evento.local.nome,
          cidade: evento.local.cidade,
        }
      : null,
    categoria: evento.categoria
      ? {
          id: evento.categoria.id,
          nome: evento.categoria.nome,
        }
      : null,
  };
}

function serializarCompra(compra: Record<string, any> | null) {
  if (!compra) return null;
  return {
    id: compra.id,
    documentId: compra.documentId,
    codigo: compra.codigo,
    quantidade: compra.quantidade,
    valorTotal: compra.valorTotal,
    estado: compra.estado,
    metodoPagamento: compra.metodoPagamento,
    dataCompra: compra.dataCompra,
    tipoBilhete: compra.tipoBilhete,
    nomeComprador: compra.nomeComprador,
    emailComprador: compra.emailComprador,
    telefoneComprador: compra.telefoneComprador,
    evento: serializarEvento(compra.evento),
    bilhetes: Array.isArray(compra.bilhetes)
      ? compra.bilhetes.map((bilhete: Record<string, any>) => ({
          id: bilhete.id,
          documentId: bilhete.documentId,
          codigo: bilhete.codigo,
          tipo: bilhete.tipo,
          preco: bilhete.preco,
          estado: bilhete.estado,
          qrCode: bilhete.qrCode,
          dataCompra: bilhete.dataCompra,
        }))
      : [],
  };
}

async function encontrarEvento(strapi: Core.Strapi, identificador: string | number) {
  if (identificador === undefined || identificador === null || identificador === '') {
    return null;
  }

  const valor = String(identificador);

  try {
    const porDocumento = await strapi.documents('api::evento.evento').findOne({
      documentId: valor,
      status: 'published',
      populate: ['local', 'categoria', 'organizador'],
    });
    if (porDocumento) return porDocumento;
  } catch {
    // identificador pode ser numérico
  }

  const idNumerico = Number(valor);
  if (Number.isNaN(idNumerico)) return null;

  const linha = await strapi.db.query('api::evento.evento').findOne({
    where: { id: idNumerico },
  });

  if (!linha?.documentId) return null;

  return strapi.documents('api::evento.evento').findOne({
    documentId: linha.documentId,
    status: 'published',
    populate: ['local', 'categoria', 'organizador'],
  });
}

async function proximoCodigoCompra(strapi: Core.Strapi) {
  const ano = new Date().getFullYear();
  const total = await strapi.db.query('api::compra.compra').count();
  return `ACM-${ano}-${String(total + 1).padStart(5, '0')}`;
}

async function proximoNumeroBilhete(strapi: Core.Strapi) {
  return strapi.db.query('api::bilhete.bilhete').count();
}

async function carregarCompraCompleta(strapi: Core.Strapi, id: number) {
  return strapi.db.query('api::compra.compra').findOne({
    where: { id },
    populate: {
      utilizador: true,
      evento: { populate: ['local', 'categoria'] },
      bilhetes: true,
    },
  });
}

export default factories.createCoreService('api::compra.compra', ({ strapi }) => ({
  async comprar(user: { id: number; documentId?: string; email?: string; username?: string }, dados: DadosCompra) {
    const quantidade = Number.parseInt(String(dados?.quantidade ?? ''), 10);
    const tipo: TipoBilhete = dados.tipo || 'Normal';
    const metodos: MetodoPagamento[] = ['M-Pesa', 'e-Mola', 'Cartão'];

    if (!Number.isFinite(quantidade) || quantidade < 1) {
      throw erroNegocio('Quantidade inválida.');
    }

    if (dados.metodoPagamento && !metodos.includes(dados.metodoPagamento)) {
      throw erroNegocio('Método de pagamento inválido.');
    }

    return strapi.db.transaction(async () => {
      const evento = await encontrarEvento(strapi, dados.eventoId);
      if (!evento) {
        throw erroNegocio('Evento não encontrado.', 404);
      }

      if (evento.estado === 'Terminado' || eventoJaOcorreu(evento)) {
        throw erroNegocio('Este evento já não está disponível para compra.');
      }

      const disponiveis = Number(evento.assentosDisponiveis);
      if (evento.assentosDisponiveis == null || Number.isNaN(disponiveis)) {
        throw erroNegocio('A disponibilidade deste evento ainda não foi configurada.');
      }

      if (disponiveis <= 0) {
        throw erroNegocio('Evento esgotado.');
      }

      if (quantidade > disponiveis) {
        throw erroNegocio(`Não existem lugares suficientes. Disponíveis: ${disponiveis}.`);
      }

      const novaDisponibilidade = disponiveis - quantidade;
      if (novaDisponibilidade < 0) {
        throw erroNegocio('Operação recusada: a disponibilidade não pode ser negativa.');
      }

      const precoUnitario = Number(evento.preco) || 0;
      const valorTotal = precoUnitario * quantidade;
      const agora = new Date();
      const codigo = await proximoCodigoCompra(strapi);

      await strapi.documents('api::evento.evento').update({
        documentId: evento.documentId,
        data: {
          assentosDisponiveis: novaDisponibilidade,
        },
        status: 'published',
      });

      const compra = await strapi.documents('api::compra.compra').create({
        data: {
          codigo,
          quantidade,
          valorTotal,
          estado: 'paga',
          metodoPagamento: dados.metodoPagamento || 'M-Pesa',
          dataCompra: agora,
          nomeComprador: dados.nomeComprador || user.username,
          emailComprador: dados.emailComprador || user.email,
          telefoneComprador: dados.telefoneComprador || '',
          tipoBilhete: tipo,
          utilizador: user.documentId || user.id,
          evento: evento.documentId,
        } as any,
      });

      const baseBilhetes = await proximoNumeroBilhete(strapi);

      for (let i = 0; i < quantidade; i += 1) {
        const codigoBilhete = `ACM-TKT-${String(baseBilhetes + i + 1).padStart(6, '0')}`;
        await strapi.documents('api::bilhete.bilhete').create({
          data: {
            codigo: codigoBilhete,
            tipo,
            preco: precoUnitario,
            estado: 'válido',
            qrCode: codigoBilhete,
            dataCompra: agora,
            utilizador: user.documentId || user.id,
            evento: evento.documentId,
            compra: compra.documentId,
          } as any,
        });
      }

      const completa = await strapi.db.query('api::compra.compra').findOne({
        where: { documentId: compra.documentId },
        populate: {
          utilizador: true,
          evento: { populate: ['local', 'categoria'] },
          bilhetes: true,
        },
      });
      return {
        ...serializarCompra(completa),
        evento: {
          ...serializarEvento(completa?.evento || evento),
          assentosDisponiveis: novaDisponibilidade,
          capacidade: evento.capacidade,
        },
      };
    });
  },

  async cancelar(user: { id: number }, identificador: string) {
    if (!identificador) {
      throw erroNegocio('Identifique a compra a cancelar.');
    }

    return strapi.db.transaction(async () => {
      const compra = await strapi.db.query('api::compra.compra').findOne({
        where: {
          $or: [{ codigo: identificador }, { documentId: identificador }],
        },
        populate: {
          utilizador: true,
          evento: true,
          bilhetes: true,
        },
      });

      if (!compra) {
        throw erroNegocio('Compra não encontrada.', 404);
      }

      if (!idDoUtilizador(compra, user.id)) {
        throw erroNegocio('Não pode cancelar compras de outro utilizador.', 403);
      }

      if (compra.estado === 'cancelada') {
        throw erroNegocio('Esta compra já foi cancelada.');
      }

      if (compra.estado !== 'paga' && compra.estado !== 'pendente') {
        throw erroNegocio('Esta compra não pode ser cancelada.');
      }

      if (eventoJaOcorreu(compra.evento)) {
        throw erroNegocio('Não é possível cancelar após a realização do evento.');
      }

      const quantidade = Number(compra.quantidade) || 0;
      const evento = compra.evento;

      if (evento?.documentId) {
        const eventoAtual = await strapi.documents('api::evento.evento').findOne({
          documentId: evento.documentId,
          status: 'published',
        });

        const disponiveis = Number(eventoAtual?.assentosDisponiveis) || 0;
        const capacidade = Number(eventoAtual?.capacidade);
        let restaurados = disponiveis + quantidade;

        if (!Number.isNaN(capacidade) && capacidade >= 0) {
          restaurados = Math.min(restaurados, capacidade);
        }

        await strapi.documents('api::evento.evento').update({
          documentId: evento.documentId,
          data: {
            assentosDisponiveis: restaurados,
          },
          status: 'published',
        });
      }

      await strapi.db.query('api::compra.compra').update({
        where: { id: compra.id },
        data: { estado: 'cancelada' },
      });

      const bilhetes = Array.isArray(compra.bilhetes) ? compra.bilhetes : [];
      for (const bilhete of bilhetes) {
        if (bilhete.estado !== 'cancelado') {
          await strapi.db.query('api::bilhete.bilhete').update({
            where: { id: bilhete.id },
            data: { estado: 'cancelado' },
          });
        }
      }

      const completa = await carregarCompraCompleta(strapi, compra.id);
      return serializarCompra(completa);
    });
  },

  async minhas(user: { id: number }) {
    const compras = await strapi.db.query('api::compra.compra').findMany({
      where: { utilizador: user.id },
      populate: {
        evento: { populate: ['local', 'categoria'] },
        bilhetes: true,
      },
      orderBy: { dataCompra: 'desc' },
    });

    return compras.map((compra: Record<string, any>) => serializarCompra(compra));
  },

  async meusBilhetes(user: { id: number }) {
    const bilhetes = await strapi.db.query('api::bilhete.bilhete').findMany({
      where: { utilizador: user.id },
      populate: {
        evento: { populate: ['local', 'categoria'] },
        compra: true,
      },
      orderBy: { dataCompra: 'desc' },
    });

    return bilhetes.map((bilhete: Record<string, any>) => ({
      id: bilhete.id,
      documentId: bilhete.documentId,
      codigo: bilhete.codigo,
      tipo: bilhete.tipo,
      preco: bilhete.preco,
      estado: bilhete.estado,
      qrCode: bilhete.qrCode,
      dataCompra: bilhete.dataCompra,
      compra: bilhete.compra
        ? {
            codigo: bilhete.compra.codigo,
            estado: bilhete.compra.estado,
            documentId: bilhete.compra.documentId,
          }
        : null,
      evento: serializarEvento(bilhete.evento),
    }));
  },

  async obterBilheteDoUtilizador(user: { id: number }, identificador: string) {
    const bilhete = await strapi.db.query('api::bilhete.bilhete').findOne({
      where: {
        $or: [{ codigo: identificador }, { documentId: identificador }],
      },
      populate: {
        utilizador: true,
        evento: { populate: ['local', 'categoria'] },
        compra: true,
      },
    });

    if (!bilhete) {
      throw erroNegocio('Bilhete não encontrado.', 404);
    }

    if (!idDoUtilizador(bilhete, user.id)) {
      throw erroNegocio('Acesso negado.', 403);
    }

    return {
      id: bilhete.id,
      documentId: bilhete.documentId,
      codigo: bilhete.codigo,
      tipo: bilhete.tipo,
      preco: bilhete.preco,
      estado: bilhete.estado,
      qrCode: bilhete.qrCode,
      dataCompra: bilhete.dataCompra,
      compra: bilhete.compra
        ? {
            codigo: bilhete.compra.codigo,
            estado: bilhete.compra.estado,
            documentId: bilhete.compra.documentId,
          }
        : null,
      evento: serializarEvento(bilhete.evento),
    };
  },
}));
