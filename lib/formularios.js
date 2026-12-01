// 📝 Formulários do sistema: perguntas, validação e conversão em cadastro de cliente.
// Funções puras (sem rede nem banco) para poderem ser testadas.

const CAMPO = (nome, rotulo, extra = {}) => ({ nome, rotulo, tipo: 'text', obrigatorio: false, ...extra });

// Perguntas de cada formulário, na mesma ordem em que aparecem para o cliente
const FORMULARIOS = {
  briefing: {
    titulo: 'Briefing Estratégico — Perfil no Google',
    descricao: 'Reúne as informações para criar, otimizar ou gerenciar o seu Perfil da Empresa no Google. Leva de 20 a 35 minutos.',
    origem: 'Formulário · Briefing',
    campos: [
      CAMPO('nome_empresa', 'Nome da empresa', { obrigatorio: true, ajuda: 'Digite exatamente como deseja aparecer no Google.' }),
      CAMPO('endereco', 'Endereço completo', { obrigatorio: true }),
      CAMPO('email_profissional', 'E-mail profissional', { obrigatorio: true, tipo: 'email' }),
      CAMPO('telefone', 'Telefone', { obrigatorio: true, tipo: 'tel' }),
      CAMPO('whatsapp', 'WhatsApp', { obrigatorio: true, tipo: 'tel' }),
      CAMPO('cnpj', 'CNPJ', { obrigatorio: true, tipo: 'cnpj' }),
      CAMPO('data_abertura', 'Data de abertura', { obrigatorio: true, tipo: 'date' }),
    ],
    // Campo que vai para cada atributo do cadastro de cliente
    paraCliente: (d) => ({
      nome: d.nome_empresa,
      empresa: d.nome_empresa,
      end: d.endereco,
      emailEmp: d.email_profissional,
      telEmp: d.telefone,
      tel: d.whatsapp,
      cnpj: d.cnpj,
      dtAbertura: d.data_abertura,
    }),
  },
  contrato: {
    titulo: 'Informações para o contrato',
    descricao: 'Para a elaboração correta do contrato, preencha tudo com atenção e precisão. O que não se aplica pode ficar em branco.',
    origem: 'Formulário · Contrato',
    campos: [
      CAMPO('razao_social', 'Razão social', { ajuda: 'Dados da empresa' }),
      CAMPO('nome_fantasia', 'Nome fantasia', { ajuda: 'Dados da empresa' }),
      CAMPO('cnpj', 'CNPJ', { ajuda: 'Dados da empresa', tipo: 'cnpj' }),
      CAMPO('endereco_empresa', 'Endereço completo da empresa (rua, número, bairro, cidade, estado, CEP)', { ajuda: 'Dados da empresa' }),
      CAMPO('telefone_empresa', 'Telefone da empresa', { ajuda: 'Dados da empresa', tipo: 'tel' }),
      CAMPO('nome_completo', 'Nome completo', { obrigatorio: true }),
      CAMPO('telefone', 'Telefone', { obrigatorio: true, tipo: 'tel' }),
      CAMPO('cpf', 'CPF', { obrigatorio: true, tipo: 'cpf' }),
      CAMPO('endereco_completo', 'Endereço completo', { obrigatorio: true }),
      CAMPO('email_contrato', 'E-mail para envio do contrato', { obrigatorio: true, tipo: 'email' }),
    ],
    paraCliente: (d) => ({
      nome: d.nome_completo,
      empresa: d.razao_social,
      fantasia: d.nome_fantasia,
      cnpj: d.cnpj,
      end: d.endereco_empresa,
      telEmp: d.telefone_empresa,
      tel: d.telefone,
      cpf: d.cpf,
      endPessoal: d.endereco_completo,
      email: d.email_contrato,
    }),
  },
  'diagnostico-clinica': {
    titulo: 'Diagnóstico da sua clínica',
    descricao: 'Em 3 minutos você nos conta como funciona a rotina da clínica. Com isso, a nossa conversa fica mais útil e a solução é desenhada para o seu caso.',
    origem: 'Diagnóstico · Clínica',
    campos: [
      CAMPO('nome_clinica', 'Nome da clínica', { obrigatorio: true, ajuda: 'Sobre a clínica' }),
      CAMPO('tipo_clinica', 'Tipo de clínica', { obrigatorio: true, tipo: 'select', opcoes: ['Odontologia', 'Estética', 'Fisioterapia', 'Psicologia', 'Nutrição', 'Emagrecimento', 'Veterinária', 'Dermatologia', 'Outra'], ajuda: 'Sobre a clínica' }),
      CAMPO('cidade', 'Cidade e bairro', { obrigatorio: true, ajuda: 'Sobre a clínica' }),
      CAMPO('profissionais', 'Quantos profissionais atendem?', { obrigatorio: true, tipo: 'select', opcoes: ['Só eu', '2 a 3', '4 a 6', 'Mais de 6'], ajuda: 'Rotina' }),
      CAMPO('consultas_dia', 'Quantas consultas por dia, mais ou menos?', { obrigatorio: true, tipo: 'select', opcoes: ['Até 5', '6 a 15', '16 a 30', 'Mais de 30'], ajuda: 'Rotina' }),
      CAMPO('como_marca', 'Como o paciente marca hoje?', { obrigatorio: true, tipo: 'select', opcoes: ['WhatsApp', 'Telefone', 'Site ou Instagram com formulário', 'Sistema de agenda', 'Outro'], ajuda: 'Rotina' }),
      CAMPO('sistema_atual', 'Usa algum sistema de gestão hoje? Qual?', { ajuda: 'Rotina' }),
      CAMPO('faltas', 'Quantas faltas (não comparecimentos) por semana?', { tipo: 'select', opcoes: ['Quase nenhuma', '1 a 3', '4 a 8', 'Mais de 8', 'Não sei'], ajuda: 'Rotina' }),
      CAMPO('prontuario', 'Como guardam o histórico dos pacientes?', { tipo: 'select', opcoes: ['Papel', 'Planilha', 'Sistema', 'Não guardamos de forma organizada'], ajuda: 'Rotina' }),
      CAMPO('convenio', 'Atendem convênio?', { tipo: 'select', opcoes: ['Sim', 'Não'], ajuda: 'Rotina' }),
      CAMPO('principal_dor', 'Qual é a maior dificuldade do dia a dia hoje?', { obrigatorio: true, tipo: 'textarea', ajuda: 'Dores' }),
      CAMPO('ja_tentou', 'Já tentou alguma solução que não funcionou? Qual?', { tipo: 'textarea', ajuda: 'Dores' }),
      CAMPO('nome_responsavel', 'Seu nome', { obrigatorio: true, ajuda: 'Contato' }),
      CAMPO('whatsapp', 'WhatsApp', { obrigatorio: true, tipo: 'tel', ajuda: 'Contato' }),
      CAMPO('email', 'E-mail (opcional)', { tipo: 'email', ajuda: 'Contato' }),
      CAMPO('melhor_horario', 'Melhor dia e horário para uma conversa de 30 minutos', { tipo: 'textarea', ajuda: 'Contato' }),
    ],
    paraCliente: (d) => ({
      nome: d.nome_responsavel,
      empresa: d.nome_clinica,
      segmento: d.tipo_clinica,
      cidade: d.cidade,
      tel: d.whatsapp,
      email: d.email,
      obsRel: `Diagnóstico: ${d.principal_dor}`,
    }),
  },
};

const soDigitos = (s) => String(s || '').replace(/\D/g, '');

function validarCampo(campo, valor) {
  if (valor === undefined || valor === null || String(valor).trim() === '') {
    return campo.obrigatorio ? 'Campo obrigatório' : null;
  }
  const v = String(valor).trim();
  if (campo.tipo === 'select' && !(campo.opcoes || []).includes(v)) return 'Escolha uma das opções';
  if (v.length > (campo.tipo === 'textarea' ? 1500 : 300)) return 'Texto muito longo';
  if (campo.tipo === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'E-mail inválido';
  if (campo.tipo === 'cnpj' && soDigitos(v).length !== 14) return 'CNPJ deve ter 14 números';
  if (campo.tipo === 'cpf' && soDigitos(v).length !== 11) return 'CPF deve ter 11 números';
  if (campo.tipo === 'tel' && soDigitos(v).length < 10) return 'Telefone incompleto';
  if (campo.tipo === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Data inválida';
  return null;
}

// Valida e limpa a resposta. Devolve { ok, erros, dados }.
function validar(tipo, corpo) {
  const form = FORMULARIOS[tipo];
  if (!form) return { ok: false, erros: { _: 'Formulário não existe' }, dados: null };
  const erros = {};
  const dados = {};
  for (const campo of form.campos) {
    const bruto = corpo?.[campo.nome];
    const erro = validarCampo(campo, bruto);
    if (erro) erros[campo.nome] = erro;
    dados[campo.nome] = bruto === undefined || bruto === null ? '' : String(bruto).trim();
  }
  return { ok: Object.keys(erros).length === 0, erros, dados };
}

// Monta o cadastro de cliente a partir da resposta validada
function paraCliente(tipo, dados, agora = new Date()) {
  const form = FORMULARIOS[tipo];
  return {
    ...form.paraCliente(dados),
    statusCli: 'Lead',
    origem: form.origem,
    archived: false,
    createdAt: agora.toISOString(),
  };
}

// Descrição pública do formulário (sem a função de conversão)
function descrever(tipo) {
  const form = FORMULARIOS[tipo];
  if (!form) return null;
  return {
    titulo: form.titulo,
    descricao: form.descricao,
    campos: form.campos.map(({ nome, rotulo, tipo: t, obrigatorio, ajuda, opcoes }) => ({ nome, rotulo, tipo: t, obrigatorio, ajuda: ajuda || '', opcoes: opcoes || [] })),
  };
}

module.exports = { FORMULARIOS, validar, paraCliente, descrever, soDigitos };
