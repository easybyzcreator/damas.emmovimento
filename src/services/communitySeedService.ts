import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { BusinessCategory, CommunitySettings } from '../types';

export const DEFAULT_COMMUNITY_SETTINGS: CommunitySettings = {
  brandName: 'Damas em movimento',
  slogan: 'Comunidade feminina de negócios, conexões reais e mulheres que se impulsionam.',
  slug: 'damas-em-movimento',
  logo: '/icon-512.png',
  backgroundImage: '',
  primaryColor: '#b07d4f',
  buttonColor: '#9c6b43',
  glassColor: '#161210',
  textColor: '#f5f0ea',
  categoryTextColor: '#e6c79c',
  brandTextColor: '#ffffff',
  detailsColor: '#d4a373',
  darkMode: true,
  adminWhatsapp: '',
  instagramUrl: '',
  introEnabled: false,
  introTitle: 'Damas em movimento',
  introSubtitle: 'Conectadas para crescer',
  introDescription:
    'Explore nossa vitrine de marcas femininas, conheça empreendedoras de confiança e fale direto pelo WhatsApp.',
  introButtonText: 'EXPLORAR VITRINE',
  introBottomText: 'DAMAS EM MOVIMENTO · VITRINE DE MARCAS',
  siteHeroBadge: 'COMUNIDADE SELETA DE EMPREENDEDORAS',
  siteHeroTitle: 'Mulheres que constroem negócios, geram conexões e crescem juntas.',
  siteHeroSubtitle:
    'A Damas em movimento reúne quase 300 empreendedoras em um ecossistema que saiu de um grupo do Whatsapp para gerar visibilidade real, indicações qualificadas, encontros presenciais e parcerias duradouras.',
  siteAboutTitle: 'Muito além de um grupo: uma vitrine viva de negócios femininos',
  siteAboutText:
    'Aqui você conhece quem está por trás de cada marca, encontra profissionais de confiança para contratar ou indicar, acompanha oportunidades exclusivas e participa de encontros pensados para fortalecer o empreendedorismo feminino.',
  siteMembersCountLabel: '+300 empreendedoras conectadas',
  sitePillarsTitle: 'Como funciona o nosso ecossistema',
  siteCtaTitle: 'Quer fazer parte da comunidade Damas em movimento?',
  siteCtaText:
    'A participação é mediante curadoria e pré-cadastro para manter a qualidade, a ética e a força das conexões dentro do grupo.',
  showcaseSubtitle:
    'Encontre marcas, produtos e serviços de mulheres empreendedoras da nossa comunidade.',
  showcaseJoinLabel: 'Quero fazer parte do grupo',
  footerButtonsEnabled: false,
  footerBtn1Enabled: false,
  footerBtn1Label: 'EVENTOS',
  footerBtn1Image: '',
  footerBtn2Enabled: false,
  footerBtn2Label: 'MENTORIA',
  footerBtn2Image: '',
  asaasMonthlyPrice: 49.9,
  asaasToleranceDays: 5,
  asaasEnabled: false,
};

export const DEFAULT_BUSINESS_CATEGORIES: BusinessCategory[] = [
  { id: 'cat_beleza', title: 'Beleza & Estética', order: 1, active: true },
  { id: 'cat_gastronomia', title: 'Gastronomia & Confeitaria', order: 2, active: true },
  { id: 'cat_saude', title: 'Saúde & Bem-Estar', order: 3, active: true },
  { id: 'cat_moda', title: 'Moda & Acessórios', order: 4, active: true },
  { id: 'cat_negocios', title: 'Consultoria & Negócios', order: 5, active: true },
  { id: 'cat_marketing', title: 'Marketing & Digital', order: 6, active: true },
  { id: 'cat_casa', title: 'Casa & Decoração', order: 7, active: true },
  { id: 'cat_educacao', title: 'Educação & Mentoria', order: 8, active: true },
  { id: 'cat_eventos', title: 'Eventos & Fotografia', order: 9, active: true },
  { id: 'cat_servicos', title: 'Serviços Profissionais', order: 10, active: true },
];

let seedPromise: Promise<void> | null = null;

/**
 * Ensures initial community settings and default Brazilian business categories exist in Firestore
 * on first boot of `app-damas-em-movimento` without overwriting user-customized data.
 */
export async function ensureCommunitySeed(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    try {
      const settingsRef = doc(db, 'configuracoes', 'geral');
      const settingsSnap = await getDoc(settingsRef);
      if (!settingsSnap.exists()) {
        await setDoc(settingsRef, DEFAULT_COMMUNITY_SETTINGS);
      }

      const catsSnap = await getDocs(collection(db, 'categorias'));
      if (catsSnap.empty) {
        await Promise.all(
          DEFAULT_BUSINESS_CATEGORIES.map((cat) => setDoc(doc(db, 'categorias', cat.id), cat))
        );
      }
    } catch (err) {
      console.warn('[communitySeed] Seed skipped or awaiting Firestore rules:', err);
    }
  })();
  return seedPromise;
}
