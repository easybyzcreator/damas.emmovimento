import { SiteFaqItem, SiteTestimonial } from '../types';

export const DEFAULT_SITE_FAQ_ITEMS: SiteFaqItem[] = [
  {
    id: 'faq_1',
    question: 'Como faço para entrar na comunidade Damas em movimento?',
    answer:
      'Basta clicar em "Quero Participar" ou "Fazer Pré-Cadastro Agora" aqui no site e responder ao breve questionário. Nossa curadoria analisa seu perfil para manter a ética, a qualidade e o equilíbrio entre os segmentos do grupo, e entra em contato direto pelo WhatsApp.',
    active: true,
  },
  {
    id: 'faq_2',
    question: 'O que está incluso para quem faz parte do grupo?',
    answer:
      'As participantes contam com presença oficial na Vitrine Pública de Marcas (com busca por nome, área e serviços), acesso ao Clube exclusivo com Vitrine do Dia 24h, busca interna de colegas, agenda de encontros presenciais, cafés de negócios e networking ativo no grupo.',
    active: true,
  },
  {
    id: 'faq_3',
    question: 'Preciso ter empresa grande ou CNPJ para participar?',
    answer:
      'Não! Recebemos desde empreendedoras autônomas e prestadoras de serviços até marcas consolidadas. O mais importante é o comprometimento profissional, entrega de qualidade e vontade genuína de construir conexões e indicações reais.',
    active: true,
  },
  {
    id: 'faq_4',
    question: 'Como funciona o Projeto Associado Damas?',
    answer:
      'É a nossa rede de benefícios e parcerias. Empresas e profissionais podem participar como Fornecedoras Parceiras oferecendo condições diferenciadas para a comunidade, enquanto as Associadas aproveitam descontos reais, visibilidade e oportunidades exclusivas.',
    active: true,
  },
  {
    id: 'faq_5',
    question: 'Posso anunciar minha marca nos espaços publicitários do site?',
    answer:
      'Sim! Temos espaços comerciais nos formatos Grande (banner principal), Médio (destaque em 2 colunas) e Pequeno (grade de 3 colunas), com período programado e botão direto para o seu WhatsApp, Instagram ou site. Clique em "Quero Anunciar" em qualquer espaço disponível para falar com nossa gestão.',
    active: true,
  },
  {
    id: 'faq_6',
    question: 'Participar do grupo ou ser Associado Damas possui mensalidade?',
    answer:
      'Sim! Tanto para fazer parte do grupo Damas em movimento quanto para ser Associado Damas existe uma assinatura mensal recorrente. Esse investimento mantém a curadoria ativa, a Vitrine Pública, o Clube exclusivo, a divulgação organizada e todos os benefícios da rede. Ao preencher o pré-cadastro, nossa gestão envia os valores e condições atualizadas direto pelo WhatsApp.',
    active: true,
  },
];

export const DEFAULT_SITE_TESTIMONIALS: SiteTestimonial[] = [
  {
    id: 'default_dep_1',
    authorName: 'Camila Ferreira',
    brandName: 'Estética & Bem-Estar',
    quote:
      'Entrar no Damas em movimento transformou a forma como meu negócio é encontrado na cidade. Já fechei parcerias reais e novas clientes chegaram direto pela Vitrine Pública.',
    active: true,
    order: 0,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'default_dep_2',
    authorName: 'Valquíria Santos',
    brandName: 'Gastronomia & Alimentação Saudável',
    quote:
      'Não é apenas mais um grupo de mensagens — é uma rede organizada onde mulheres indicam o trabalho umas das outras com confiança e celebram juntas cada conquista.',
    active: true,
    order: 1,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'default_dep_3',
    authorName: 'Tânia Jardim',
    brandName: 'Empreendedora da Comunidade',
    quote:
      'Os encontros presenciais e a divulgação estruturada no Clube deram muito mais profissionalismo e movimento para a minha marca. Vale cada conexão construída aqui.',
    active: true,
    order: 2,
    createdAt: 0,
    updatedAt: 0,
  },
];

export const DEFAULT_FOUNDER_CONTENT = {
  kicker: 'Idealizadora do Projeto',
  name: 'Jaqueline Neves Porfirio',
  role: 'Idealizadora · Damas em movimento',
  image:
    'https://raw.githubusercontent.com/easybyzcreator/imagens/4eeec36315bb89d9e0001797e2478a947af2ecec/jaque%20-%20damas%20em%20movimento.jpeg',
  bio: 'O Damas em movimento nasceu do desejo genuíno de unir mulheres empreendedoras em um ambiente acolhedor, organizado e verdadeiramente voltado a gerar negócios.\n\nO que começou como um grupo no WhatsApp cresceu com propósito, curadoria e movimento constante — hoje conectando centenas de marcas lideradas por mulheres através da Vitrine Pública, do Clube exclusivo e de encontros presenciais que transformam contatos em parcerias duradouras.',
  quote:
    'Quando uma mulher coloca sua marca em movimento ao lado de outras mulheres fortes, toda a comunidade cresce junta.',
};

export const DEFAULT_PARTNER_CONTENT = {
  label: 'Parceria Tecnológica & Plataforma',
  name: 'Pati - Easy Byz Creator',
  logo: '/pati-ebc.webp',
  text: 'Tecnologia e experiência digital desenvolvidas sob medida para dar vida ao ecossistema Damas em movimento — integrando a Vitrine Pública, o Clube exclusivo das membras e a gestão profissional da comunidade.',
  ctaLabel: 'Conhecer a Easy Byz',
};

export const DEFAULT_EXCELLENCE_SEAL_IMAGE =
  'https://raw.githubusercontent.com/easybyzcreator/imagens/81cd884949d52a7d15b395477521c1dcd622a895/selo%20damas%20de%20excelencia.png';

export const DEFAULT_EXCELLENCE_SEAL_CONTENT = {
  kicker: 'Certificação Oficial de Atendimento',
  title: 'Selo Damas de Excelência',
  shortSummary:
    'Marcas com o Selo Damas de Excelência concluíram nossa capacitação oficial em atendimento ao cliente e foram aprovadas na avaliação de qualidade da comunidade.',
  fullDescription:
    'Mais do que visibilidade, valorizamos a experiência real de quem compra das nossas empreendedoras. O Selo Damas de Excelência identifica as marcas da comunidade que concluíram integralmente nossas aulas de excelência no atendimento ao cliente e atingiram aprovação na avaliação oficial — garantindo confiança, cuidado e profissionalismo do primeiro contato ao pós-venda.',
};

