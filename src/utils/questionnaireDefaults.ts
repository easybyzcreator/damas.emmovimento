import { QuestionnaireQuestion } from '../types';

export const DEFAULT_JOIN_QUESTIONNAIRE_QUESTIONS: QuestionnaireQuestion[] = [
  {
    id: 'q_segmento',
    label: 'Quais produtos ou serviços você oferece hoje?',
    type: 'textarea',
    placeholder: 'Conte resumidamente o que você vende ou presta de serviço...',
    required: true,
    active: true,
  },
  {
    id: 'q_tempo',
    label: 'Há quanto tempo atua com a sua marca/negócio?',
    type: 'select',
    options: [
      'Estou começando agora (menos de 6 meses)',
      'De 6 meses a 2 anos',
      'De 2 a 5 anos',
      'Mais de 5 anos',
    ],
    required: false,
    active: true,
  },
  {
    id: 'q_objetivo',
    label: 'O que você mais busca ao entrar no Damas em movimento?',
    type: 'checkbox',
    options: [
      'Networking e novas clientes',
      'Parcerias com outras empreendedoras',
      'Visibilidade na Vitrine Digital',
      'Eventos presenciais e cafés de negócios',
    ],
    required: false,
    active: true,
  },
  {
    id: 'q_origem',
    label: 'Como você conheceu o Damas em movimento?',
    type: 'text',
    placeholder: 'Ex: Indicação de uma amiga, Instagram, evento...',
    required: false,
    active: true,
  },
];

export function resolveActiveQuestionnaireQuestions(
  saved?: QuestionnaireQuestion[]
): QuestionnaireQuestion[] {
  const source =
    Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_JOIN_QUESTIONNAIRE_QUESTIONS;
  return source.filter((q) => q && q.active !== false && q.label.trim().length > 0);
}
