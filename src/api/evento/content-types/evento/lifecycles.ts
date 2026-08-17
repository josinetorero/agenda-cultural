export default {
  beforeCreate(event: { params: { data: Record<string, unknown> } }) {
    const { data } = event.params;

    if (data.capacidade != null && data.assentosDisponiveis == null) {
      data.assentosDisponiveis = data.capacidade;
    }
  },

  beforeUpdate(event: { params: { data: Record<string, unknown> } }) {
    const { data } = event.params;

    if (data.capacidade != null && data.assentosDisponiveis == null) {
      data.assentosDisponiveis = data.capacidade;
    }
  },
};
