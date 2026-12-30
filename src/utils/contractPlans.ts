import { ContractPeriodicity, ContractPlanKey, StandardContractPlanKey } from '../types';

export interface ContractPlanPreset {
  key: ContractPlanKey;
  label: string;
  shortLabel: string;
  badge: string;
  priceLabel: string;
  periodNote: string;
  serviceName: string;
  periodicity: ContractPeriodicity;
  periodicityLabel: string;
  monthlyValue: number;
  setupFee: number;
  benefits: string[];
  activationInstructions: string;
  clausesText: string;
}

export const EXTRA_BRAND_CLAUSE_HEADING = 'CLÁUSULA ADICIONAL – CADASTRO DE MARCA EXTRA';

export const CONTRACT_PLAN_PRESETS: Record<ContractPlanKey, ContractPlanPreset> = {
  comunidade: {
    key: 'comunidade',
    label: 'Comunidade',
    shortLabel: 'Comunidade (Anual)',
    badge: 'PARA EMPREENDEDORAS',
    priceLabel: 'R$ 43,80/mês',
    periodNote: 'Contrato anual · cobrança recorrente e renovação automática',
    serviceName: 'Plano Comunidade Damas em movimento',
    periodicity: 'anual',
    periodicityLabel: 'ANUAL (COBRANÇA MENSAL RECORRENTE · RENOVAÇÃO AUTOMÁTICA)',
    monthlyValue: 43.8,
    setupFee: 0,
    benefits: [
      'Perfil oficial da sua marca na Vitrine Pública',
      'Participação ativa no grupo e rede de indicações qualificadas',
      'Acesso ao Clube das Membras (Vitrine do Dia 24h e busca interna)',
      'Acesso à agenda de encontros presenciais e cafés de negócios',
    ],
    activationInstructions: [
      'Para que a gestão da comunidade ative o seu acesso ao Clube das Membras e publique a sua marca na Vitrine Pública, a CONTRATANTE deverá seguir os passos abaixo:',
      '',
      '1. Confirmação de Cadastro e Assinatura: Preencher corretamente todos os dados cadastrais deste contrato e concluir a assinatura eletrônica ao final da página.',
      '',
      '2. Envio da Identidade Visual: Enviar o logotipo da marca em alta resolução (1080×1080, preferencialmente com fundo branco ou claro), descrição dos produtos/serviços, WhatsApp, Instagram e site (se houver).',
      '',
      '3. Pagamento da Mensalidade: Efetuar o pagamento conforme o plano anual escolhido. Após a confirmação, a CONTRATADA liberará o código individual e intransferível de acesso ao Clube.',
      '',
      '4. Prazo de Ativação: A liberação da Vitrine Pública e do acesso ao Clube ocorre em até 2 dias úteis após a assinatura deste contrato e confirmação do primeiro pagamento.',
    ].join('\n'),
    clausesText: [
      'CLÁUSULA 1 – DO OBJETO (PLANO COMUNIDADE)',
      'O presente contrato tem por objeto a adesão da CONTRATANTE ao Plano Comunidade da rede empresarial feminina DAMAS EM MOVIMENTO, contemplando a publicação oficial da sua marca na Vitrine Pública, acesso individual ao Clube das Membras (Vitrine do Dia 24h, diretório interno e agenda de eventos), participação ativa no grupo oficial e divulgação estruturada dentro do movimento.',
      '1.1. Este plano não inclui os descontos e vantagens da rede externa de benefícios do Projeto Associado Damas, que pertencem aos planos que contemplam o módulo Associado.',
      '',
      'CLÁUSULA 2 – DO ACESSO INDIVIDUAL E INTRANSFERÍVEL',
      'O acesso ao Clube das Membras e aos grupos oficiais da comunidade é estritamente pessoal e intransferível, sendo vedado o compartilhamento de código individual ou acessos com terceiros não autorizados.',
      '',
      'CLÁUSULA 3 – VIGÊNCIA ANUAL, VALORES E RENOVAÇÃO AUTOMÁTICA',
      '3.1. O presente contrato possui vigência anual de 12 (doze) meses, com cobrança mensal recorrente no valor indicado no Quadro 03, expresso em moeda corrente nacional (Real - R$).',
      '3.2. Ao término do ciclo de 12 (doze) meses, o contrato será renovado automaticamente por igual período anual, salvo manifestação expressa de não renovação enviada à gestão com antecedência mínima de 30 (trinta) dias antes da data de renovação.',
      '3.3. O não pagamento da parcela até a data de vencimento poderá ocasionar a suspensão temporária da exibição da marca na Vitrine Pública e do acesso ao Clube até a regularização.',
      '3.4. Em caso de atraso superior ao prazo de tolerância, poderão incidir multa moratória de 2% sobre o valor em atraso e juros de mora de 1% ao mês.',
      '',
      'CLÁUSULA 4 – POLÍTICA DE ARREPENDIMENTO E CANCELAMENTO',
      '4.1. A CONTRATANTE possui direito de arrependimento integral no prazo de 7 (sete) dias corridos contados da contratação inicial.',
      '4.2. Após o prazo de 7 (sete) dias, não há reembolso de parcelas já pagas. Por se tratar de adesão com condição diferenciada de contrato anual, o pedido de cancelamento antecipado deverá ser formalizado junto à gestão antes do próximo vencimento, sujeitando-se às condições vigentes de encerramento do ciclo anual.',
      '',
      'CLÁUSULA 5 – CONDUTA, ÉTICA E RESPONSABILIDADE PELOS SERVIÇOS',
      '5.1. Cada empreendedora é integralmente responsável pela veracidade das informações publicadas em seu perfil, pelos preços praticados, pela qualidade de seus produtos/serviços e pelas negociações realizadas diretamente com clientes ou colegas.',
      '5.2. A CONTRATADA atua como facilitadora de conexões e vitrine digital, não intermediando pagamentos entre a CONTRATANTE e seus clientes finais.',
      '',
      'CLÁUSULA 6 – PRIVACIDADE E USO DE IMAGEM DA MARCA',
      'A CONTRATANTE autoriza a exibição pública do nome da marca, logotipo, descrição, cidade, Instagram, site e WhatsApp comercial na Vitrine Pública, Site Institucional e materiais de divulgação da comunidade enquanto mantiver o contrato ativo.',
      '',
      'CLÁUSULA 7 – FORO',
      'Fica eleito o foro da comarca da sede da CONTRATADA para dirimir quaisquer dúvidas ou controvérsias oriundas deste instrumento, com renúncia expressa a qualquer outro.',
    ].join('\n'),
  },

  comunidade_associado: {
    key: 'comunidade_associado',
    label: 'Comunidade + Benefícios de Associado',
    shortLabel: 'Comunidade + Associado (Anual)',
    badge: 'MAIS COMPLETO',
    priceLabel: 'R$ 58,80/mês',
    periodNote: 'Contrato anual · cobrança recorrente e renovação automática',
    serviceName: 'Plano Comunidade + Benefícios de Associado Damas em movimento',
    periodicity: 'anual',
    periodicityLabel: 'ANUAL (COBRANÇA MENSAL RECORRENTE · RENOVAÇÃO AUTOMÁTICA)',
    monthlyValue: 58.8,
    setupFee: 0,
    benefits: [
      'Todos os benefícios da Comunidade inclusos (Vitrine Pública + Clube + Grupo)',
      'Acesso integral à rede de benefícios e descontos do Projeto Associado Damas',
      'Oportunidades ampliadas de parcerias e conexões estratégicas',
      'Melhor custo-benefício para viver o ecossistema por completo',
    ],
    activationInstructions: [
      'Para ativar o seu acesso completo ao Clube das Membras, publicar sua marca na Vitrine Pública e liberar os benefícios do Projeto Associado Damas, a CONTRATANTE deverá seguir os passos abaixo:',
      '',
      '1. Confirmação de Cadastro e Assinatura: Preencher corretamente todos os dados cadastrais deste contrato e concluir a assinatura eletrônica ao final da página.',
      '',
      '2. Pagamento da Mensalidade: Após concluir a assinatura, finalize o pagamento pelo link seguro do Asaas. Assim que confirmado, a gestão liberará o seu código individual de acesso ao Clube e à rede de benefícios.',
      '',
      '3. Envio da Identidade Visual: Enviar o logotipo da marca em alta resolução (1080×1080, preferencialmente com fundo branco ou claro), descrição dos produtos/serviços, WhatsApp, Instagram e site (se houver).',
      '',
      '4. Prazo de Ativação: A liberação integral ocorre em até 2 dias úteis após a assinatura deste contrato e confirmação do primeiro pagamento.',
    ].join('\n'),
    clausesText: [
      'CLÁUSULA 1 – DO OBJETO (PLANO COMUNIDADE + BENEFÍCIOS DE ASSOCIADO)',
      'O presente contrato tem por objeto a adesão completa da CONTRATANTE ao ecossistema DAMAS EM MOVIMENTO, reunindo: (a) presença oficial da marca na Vitrine Pública, acesso ao Clube das Membras (Vitrine do Dia 24h, diretório interno, grupo oficial e agenda de encontros presenciais); e (b) acesso integral à rede de benefícios, descontos e condições diferenciadas do Projeto Associado Damas.',
      '',
      'CLÁUSULA 2 – REGRAS DO PROJETO ASSOCIADO DAMAS E ACESSO INDIVIDUAL',
      '2.1. O acesso ao Clube das Membras, aos grupos oficiais e à rede de benefícios do Associado Damas é estritamente pessoal e intransferível.',
      '2.2. Os descontos e condições especiais oferecidos pelas marcas parceiras do Associado Damas são válidos enquanto a assinatura da CONTRATANTE estiver ativa e em dia, observadas as regras divulgadas por cada estabelecimento ou profissional parceiro.',
      '',
      'CLÁUSULA 3 – VIGÊNCIA ANUAL, VALORES E RENOVAÇÃO AUTOMÁTICA',
      '3.1. O presente contrato possui vigência anual de 12 (doze) meses, com cobrança mensal recorrente no valor indicado no Quadro 03, expresso em moeda corrente nacional (Real - R$).',
      '3.2. Ao término do ciclo de 12 (doze) meses, o contrato será renovado automaticamente por igual período anual, salvo manifestação expressa de não renovação enviada à gestão com antecedência mínima de 30 (trinta) dias antes da data de renovação.',
      '3.3. O não pagamento da parcela até a data de vencimento poderá ocasionar a suspensão temporária da marca na Vitrine Pública, do acesso ao Clube e do usufruto dos benefícios do Associado Damas até a regularização.',
      '3.4. Em caso de atraso superior ao prazo de tolerância, poderão incidir multa moratória de 2% sobre o valor em atraso e juros de mora de 1% ao mês.',
      '',
      'CLÁUSULA 4 – POLÍTICA DE ARREPENDIMENTO E CANCELAMENTO',
      '4.1. A CONTRATANTE possui direito de arrependimento integral no prazo de 7 (sete) dias corridos contados da contratação inicial.',
      '4.2. Após o prazo de 7 (sete) dias, não há reembolso de parcelas já pagas. Por se tratar de adesão com condição diferenciada de contrato anual, o pedido de cancelamento antecipado deverá ser formalizado junto à gestão antes do próximo vencimento, sujeitando-se às condições vigentes de encerramento do ciclo anual.',
      '',
      'CLÁUSULA 5 – CONDUTA, ÉTICA E RESPONSABILIDADE PELOS SERVIÇOS',
      '5.1. Cada empreendedora é integralmente responsável pela veracidade das informações publicadas em seu perfil, pelos preços praticados, pela qualidade de seus produtos/serviços e pelas negociações realizadas diretamente com clientes ou colegas.',
      '5.2. A CONTRATADA atua como facilitadora de conexões, vitrine digital e curadoria da rede Associado Damas, não intermediando pagamentos nem respondendo solidariamente pela prestação direta de serviços entre parceiras e clientes finais.',
      '',
      'CLÁUSULA 6 – PRIVACIDADE E USO DE IMAGEM DA MARCA',
      'A CONTRATANTE autoriza a exibição pública do nome da marca, logotipo, descrição, cidade, Instagram, site e WhatsApp comercial na Vitrine Pública, Site Institucional e materiais de divulgação da comunidade enquanto mantiver o contrato ativo.',
      '',
      'CLÁUSULA 7 – FORO',
      'Fica eleito o foro da comarca da sede da CONTRATADA para dirimir quaisquer dúvidas ou controvérsias oriundas deste instrumento, com renúncia expressa a qualquer outro.',
    ].join('\n'),
  },

  somente_associado: {
    key: 'somente_associado',
    label: 'Associado',
    shortLabel: 'Associado (Recorrente)',
    badge: 'REDE DE BENEFÍCIOS',
    priceLabel: 'R$ 36,90/mês',
    periodNote: 'Assinatura recorrente · acesso aos benefícios da rede',
    serviceName: 'Plano Associado Damas (Rede de Benefícios)',
    periodicity: 'mensal',
    periodicityLabel: 'MENSAL (ASSINATURA RECORRENTE)',
    monthlyValue: 36.9,
    setupFee: 0,
    benefits: [
      'Descontos e condições diferenciadas em marcas e profissionais parceiros',
      'Acesso ao Catálogo exclusivo de Benefícios do Associado Damas',
      'Apoio direto ao empreendedorismo feminino local',
      'Ativação rápida e prática',
    ],
    activationInstructions: [
      'Para ativar o seu acesso à rede de descontos e benefícios do Projeto Associado Damas, a CONTRATANTE deverá seguir os passos abaixo:',
      '',
      '1. Confirmação de Cadastro e Assinatura: Preencher seus dados pessoais neste contrato e concluir a assinatura eletrônica ao final da página.',
      '',
      '2. Pagamento da Assinatura Mensal: Após concluir a assinatura, finalize o pagamento pelo link seguro do Asaas conforme o Quadro 03.',
      '',
      '3. Liberação dos Benefícios: Após a confirmação do pagamento, a gestão liberará em até 1 dia útil a sua confirmação de Associada ativa e o link de acesso ao Catálogo de Benefícios Associado Damas.',
    ].join('\n'),
    clausesText: [
      'CLÁUSULA 1 – DO OBJETO (PLANO ASSOCIADO)',
      '1.1. O presente instrumento tem por objeto a adesão da CONTRATANTE exclusivamente à rede de benefícios e vantagens do Projeto Associado Damas, integrante do ecossistema DAMAS EM MOVIMENTO.',
      '1.2. Este plano confere acesso ao catálogo de descontos, condições diferenciadas e ações especiais junto às marcas e profissionais parceiros credenciados, não contemplando cadastro de marca na Vitrine Pública, divulgação na Vitrine do Dia 24h ou participação no grupo comercial de empreendedoras (exclusivos do plano Comunidade + Benefícios de Associado).',
      '',
      'CLÁUSULA 2 – USO PESSOAL DOS BENEFÍCIOS',
      '2.1. A condição de Associada é pessoal e intransferível, podendo ser exigida comprovação de assinatura ativa no momento da utilização dos benefícios junto às parceiras.',
      '2.2. Os descontos e condições especiais seguem as regras informadas por cada parceira participante e podem ser atualizados conforme a curadoria da rede.',
      '',
      'CLÁUSULA 3 – ASSINATURA MENSAL RECORRENTE E VENCIMENTO',
      '3.1. A presente adesão opera sob regime de assinatura mensal recorrente, sem fidelidade anual, no valor indicado no Quadro 03, expresso em moeda corrente nacional (Real - R$).',
      '3.2. O não pagamento da mensalidade até a data de vencimento suspenderá automaticamente o direito ao uso dos benefícios da rede até a regularização.',
      '',
      'CLÁUSULA 4 – ARREPENDIMENTO E CANCELAMENTO SIMPLIFICADO',
      '4.1. A CONTRATANTE possui direito de arrependimento integral no prazo de 7 (sete) dias corridos contados da adesão inicial.',
      '4.2. Após esse prazo, a assinatura poderá ser cancelada a qualquer momento, sem multa rescisória, mediante solicitação à gestão com antecedência mínima de 5 (cinco) dias antes do próximo vencimento. Não há reembolso proporcional de mensalidades já pagas referentes ao ciclo em curso.',
      '',
      'CLÁUSULA 5 – RESPONSABILIDADE DAS PARCEIRAS',
      'A CONTRATADA realiza a curadoria e divulgação da rede Associado Damas, sendo cada empresa ou profissional parceira integralmente responsável pela entrega, garantia, preços e qualidade dos produtos ou serviços adquiridos pela CONTRATANTE.',
      '',
      'CLÁUSULA 6 – PRIVACIDADE DE DADOS',
      'Os dados cadastrais informados neste contrato serão utilizados exclusivamente para controle de assinatura, validação da condição de Associada ativa e comunicação de novidades e benefícios da rede.',
      '',
      'CLÁUSULA 7 – FORO',
      'Fica eleito o foro da comarca da sede da CONTRATADA para dirimir quaisquer dúvidas ou controvérsias oriundas deste instrumento, com renúncia expressa a qualquer outro.',
    ].join('\n'),
  },

  personalizado: {
    key: 'personalizado',
    label: 'Personalizado',
    shortLabel: 'Plano Personalizado',
    badge: 'CONDIÇÃO ESPECIAL',
    priceLabel: 'Livre',
    periodNote: 'Defina serviço, valor, periodicidade e cláusulas livremente',
    serviceName: 'Comunidade Damas em movimento (Plano Personalizado)',
    periodicity: 'mensal',
    periodicityLabel: 'MENSAL (CONTRATO ANUAL)',
    monthlyValue: 58.8,
    setupFee: 0,
    benefits: [],
    activationInstructions: '',
    clausesText: '',
  },
};

export const STANDARD_CONTRACT_PLAN_KEYS: StandardContractPlanKey[] = [
  'comunidade_associado',
  'somente_associado',
];

function formatBRLCompact(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function buildExtraBrandClauseBlock(
  extraBrandCount = 1,
  extraBrandMonthlyValue = 0,
  extraBrandNotes = ''
): string {
  const qty = Math.max(1, Math.min(10, Math.round(extraBrandCount || 1)));
  const qtyLabel = qty === 1 ? '1 (uma) marca adicional' : `${qty} marcas adicionais`;
  const valueSentence =
    extraBrandMonthlyValue > 0
      ? `Pelo cadastro de ${qtyLabel}, acresce-se o valor mensal de ${formatBRLCompact(extraBrandMonthlyValue)}, cobrado em conjunto com a assinatura principal.`
      : `O valor adicional referente ao cadastro de ${qtyLabel} será definido/confirmado em anexo ou conforme condição comercial vigente acordada entre as partes.`;
  const notesSentence = extraBrandNotes.trim()
    ? ` Observação sobre a marca adicional: ${extraBrandNotes.trim()}.`
    : '';

  return [
    EXTRA_BRAND_CLAUSE_HEADING,
    `Fica incluída neste instrumento a opção de cadastro de ${qtyLabel} vinculada ao mesmo login e número de WhatsApp da CONTRATANTE, permitindo a exibição independente de cada marca na Vitrine Pública (inclusive em áreas de atuação distintas) e o direito a 1 (uma) publicação diária na Vitrine do Dia 24h para cada marca ativa. ${valueSentence}${notesSentence}`,
  ].join('\n');
}

/**
 * Inserts, updates, or removes the Extra Brand clause block inside clausesText
 * cleanly without duplicating it.
 */
export function syncExtraBrandClauseInText(
  clausesText: string,
  includeExtraBrand: boolean,
  extraBrandCount = 1,
  extraBrandMonthlyValue = 0,
  extraBrandNotes = ''
): string {
  const normalized = String(clausesText || '').trim();
  const blocks = normalized
    ? normalized.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)
    : [];

  const filtered = blocks.filter(
    (b) => !b.toUpperCase().startsWith(EXTRA_BRAND_CLAUSE_HEADING.toUpperCase())
  );

  if (!includeExtraBrand) {
    return filtered.join('\n\n');
  }

  const extraBlock = buildExtraBrandClauseBlock(
    extraBrandCount,
    extraBrandMonthlyValue,
    extraBrandNotes
  );

  // Place right before the FORO clause if present, otherwise at the end
  const foroIdx = filtered.findIndex((b) => /^CL[ÁA]USULA\s+\d+\s*[–-]\s*FORO/i.test(b));
  if (foroIdx >= 0) {
    filtered.splice(foroIdx, 0, extraBlock);
  } else {
    filtered.push(extraBlock);
  }

  return filtered.join('\n\n');
}
