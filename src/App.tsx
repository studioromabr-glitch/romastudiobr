import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import MoedaRoma from './MoedaRoma';
import AccordionGallery from './AccordionGallery';
import GradientText from './GradientText';
import StarBorder from './StarBorder';

const HEADER_LOGO_SRC = '/Roma Studio Logo with Red Arch Emblem.png';
const MOEDA_FRENTE_SRC = '/moeda-frente.png';
const MOEDA_VERSO_SRC = '/moeda-verso.png';
const PILLARS_BG_SRC = '/Ancient Rome in Cream and Burgundy.png';
const WHATSAPP_NUMBER = '5519978266328';

const SERVICE_NAV = [
  { id: 'sites', label: 'Sites', index: 0, topic: 'I. Desenvolvimento de Sites' },
  { id: 'social', label: 'Social Media', index: 1, topic: 'II. Social Media' },
  { id: 'trafego', label: 'Tráfego Pago', index: 2, topic: 'III. Tráfego Pago' },
  { id: 'acompanhamento', label: 'Acompanhamento', index: 3, topic: 'IV. Acompanhamento Estratégico' },
];

export function App() {
  const [activeServiceIndex, setActiveServiceIndex] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [policiesOpen, setPoliciesOpen] = useState(false);
  const [interestTopic, setInterestTopic] = useState('Projeto Completo');
  const [name, setName] = useState('');
  const [business, setBusiness] = useState('');
  const [showStaticCoin, setShowStaticCoin] = useState(true);

  useEffect(() => {
    const preload = (src: string) => {
      const img = new Image();
      img.src = src;
      img.decoding = 'async';
    };
    preload(MOEDA_FRENTE_SRC);
    preload(MOEDA_VERSO_SRC);

    const timer = window.setTimeout(() => {
      setShowStaticCoin(false);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, []);

  const openInterest = (topic = 'Projeto Completo') => {
    setInterestTopic(topic);
    setModalOpen(true);
    setMobileMenuOpen(false);
  };

  const handleNavigateToService = (index: number) => {
    setActiveServiceIndex(index);
    setMobileMenuOpen(false);
    const element = document.getElementById('servicos');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const sendWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanBusiness = business.trim();
    const text = encodeURIComponent(
      `Olá, Roma Studio!${cleanName ? ` Me chamo ${cleanName}` : ''}${cleanBusiness ? ` (${cleanBusiness})` : ''} e tenho interesse em: ${interestTopic}.`
    );
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`,
      '_blank',
      'noopener,noreferrer'
    );
    setModalOpen(false);
  };

  const galleryItems = [
    {
      image: '/Classical Ruins Digital Design Banner.png',
      label: 'I. Desenvolvimento de Sites',
      onSelect: () => openInterest('I. Desenvolvimento de Sites'),
    },
    {
      image: '/Roman Social Media Forum.png',
      label: 'II. Social Media',
      onSelect: () => openInterest('II. Social Media'),
    },
    {
      image: '/Ancient City Paid Traffic Campaign.png',
      label: 'III. Tráfego Pago',
      onSelect: () => openInterest('III. Tráfego Pago'),
    },
    {
      image: '/Acompanhamento Estratégico em Roma.png',
      label: 'IV. Acompanhamento Estratégico',
      objectPosition: '75% center',
      onSelect: () => openInterest('IV. Acompanhamento Estratégico'),
    },
  ];

  return (
    <div id="inicio" className="min-h-screen bg-[#F6F2E9] text-[#121212]">
      {/* 1. FAIXA SUPERIOR DE DESTAQUE */}
      <div className="bg-[#121212] text-[#F6F2E9] text-[11px] sm:text-xs py-2.5 px-4 text-center tracking-[0.18em] uppercase font-medium">
        <span>DIAGNÓSTICO DIGITAL ESTRATÉGICO PARA A SUA MARCA. </span>
        <button
          type="button"
          onClick={() => openInterest('Diagnóstico Digital Gratuito')}
          className="underline underline-offset-4 text-[#F6F2E9] hover:text-[#ff4d4d] font-semibold cursor-pointer ml-1"
        >
          TENHO INTERESSE.
        </button>
      </div>

      {/* 2. CABEÇALHO EQUILIBRADO COM LOGO INTEIRA */}
      <header className="sticky top-0 z-40 bg-[#F6F2E9]/95 backdrop-blur-sm border-b border-[#121212]/10">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between gap-4">
          <a href="#inicio" className="flex items-center shrink-0 h-16 overflow-hidden">
            <img
              src={HEADER_LOGO_SRC}
              alt="Roma Studio"
              className="h-[92px] w-auto object-contain"
            />
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-[#121212]/80">
            <a href="#inicio" className="hover:text-[#C41212] transition-colors">
              Início
            </a>
            {SERVICE_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateToService(item.index)}
                className="hover:text-[#C41212] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <a href="#contato" className="hover:text-[#C41212] transition-colors">
              Fale Conosco
            </a>
          </nav>

          <div className="hidden md:flex items-center shrink-0">
            <button
              type="button"
              onClick={() => openInterest('Projeto Completo')}
              className="px-7 py-3 bg-[#C41212] text-[#F6F2E9] text-sm font-bold tracking-wide hover:bg-[#9E0E0E] transition-colors cursor-pointer"
            >
              Tenho Interesse
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#121212]"
            aria-label="Abrir menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#121212]/10 bg-[#F6F2E9] px-6 py-5 space-y-3">
            <a
              href="#inicio"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-semibold border-b border-[#121212]/10"
            >
              Início
            </a>
            {SERVICE_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateToService(item.index)}
                className="block w-full text-left py-2 text-sm font-semibold border-b border-[#121212]/10"
              >
                {item.label}
              </button>
            ))}
            <a
              href="#contato"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-semibold border-b border-[#121212]/10"
            >
              Fale Conosco
            </a>
            <button
              type="button"
              onClick={() => openInterest('Projeto Completo')}
              className="w-full mt-2 py-3.5 bg-[#C41212] text-[#F6F2E9] text-sm font-bold"
            >
              Tenho Interesse
            </button>
          </div>
        )}
      </header>

      {/* 3. HERO SECTION COM MOEDA CIRCULAR REFLETIVA QUE GIRA */}
      <section className="relative overflow-hidden border-b border-[#121212]/10">
        <div className="max-w-6xl mx-auto px-6 py-16 sm:py-24 lg:py-28 grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#121212]/65">
              ESTRATÉGIA, CRIATIVIDADE &amp; PERFORMANCE
            </p>

            <h1 className="text-4xl sm:text-6xl lg:text-[60px] font-extrabold tracking-tight leading-[1.05] text-[#121212] uppercase">
              <span className="block sm:whitespace-nowrap">A SUA MARCA NO</span>
              <span className="block">
                <GradientText
                  colors={['#C41212', '#FF3B3B', '#7D0909', '#C41212']}
                  animationSpeed={5}
                  glow={0.22}
                >
                  PRÓXIMO NÍVEL.
                </GradientText>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#121212]/75 max-w-xl leading-relaxed font-medium">
              Criamos experiências digitais, fortalecemos marcas e conectamos estratégia e
              criatividade para gerar crescimento e resultados reais.
            </p>

            <div className="pt-3 flex flex-wrap items-center gap-4">
              <StarBorder
                onClick={() => openInterest('Projeto Completo')}
                theme="dark"
                backgroundColor="#C41212"
                textColor="#F6F2E9"
                borderColor="rgba(246, 242, 233, 0.25)"
                color="#FFF4E0"
                trailColor="#FF3B3B"
                radius={6}
                thickness={2.5}
                duration={3.2}
                trailLength={0.42}
                stars={1}
                glow={1}
                sparkle={true}
                hover="lap"
                clickPulse
                className="px-8 py-4 text-sm font-bold tracking-wide hover:bg-[#9E0E0E] transition-colors"
              >
                Tenho Interesse
              </StarBorder>

              <a
                href="#servicos"
                className="px-6 py-3.5 text-sm font-bold text-[#121212] border-b-2 border-[#121212] hover:text-[#C41212] hover:border-[#C41212] transition-colors"
              >
                Conhecer serviços
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 flex items-center justify-center">
            {showStaticCoin ? (
              <img
                src={MOEDA_FRENTE_SRC}
                alt="Roma Studio"
                width={350}
                height={350}
                loading="eager"
                decoding="sync"
                className="w-[350px] h-[350px] rounded-full object-cover select-none"
              />
            ) : (
              <MoedaRoma
                frontSrc={MOEDA_FRENTE_SRC}
                backSrc={MOEDA_VERSO_SRC}
                size={350}
              />
            )}
          </div>
        </div>
      </section>

      {/* 4. SERVIÇOS EM GALERIA COM NAVEGAÇÃO POR SETAS E ARRASTO */}
      <section id="servicos" className="relative overflow-hidden py-20 lg:py-28">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
          <img
            src={PILLARS_BG_SRC}
            alt=""
            className="w-full h-full object-cover object-bottom opacity-15"
          />
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#F6F2E9] to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#F6F2E9] to-transparent" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#121212]/15">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-[#C41212] font-bold mb-3">
                Design, Estratégia &amp; Alta Conversão
              </p>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#121212] uppercase">
                Nossos Serviços
              </h2>
            </div>
            <p className="text-sm text-[#121212]/75 max-w-md leading-relaxed">
              Arraste para o lado ou use as setinhas para navegar entre as frentes e clique no painel ativo para solicitar atendimento.
            </p>
          </div>

          <AccordionGallery
            key={activeServiceIndex}
            items={galleryItems}
            defaultIndex={activeServiceIndex}
            accentColor="#C41212"
            overlayColor="#121212"
            textColor="#ffffff"
            height={480}
            gap={12}
            radius={16}
            expandRatio={0.62}
            grayscale={true}
          />
        </div>
      </section>

      {/* 5. CTA FINAL ESCURO DE CONTRASTE */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="bg-[#121212] text-[#F6F2E9] p-10 sm:p-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs uppercase tracking-[0.25em] text-[#C41212] font-bold">
              Roma Studio
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold uppercase leading-tight">
              Pronto para acelerar o crescimento da sua empresa?
            </h2>
            <p className="text-sm sm:text-base text-[#F6F2E9]/75">
              Fale diretamente com nossa equipe para alinhar escopo, prazos e estratégia.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openInterest('Projeto Completo — Roma Studio')}
            className="px-8 py-4 bg-[#C41212] text-[#F6F2E9] text-sm font-bold tracking-wide hover:bg-[#9E0E0E] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
          >
            Tenho Interesse
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 6. RODAPÉ */}
      <footer id="contato" className="border-t border-[#121212]/12 bg-[#EFE9DD]">
        <div className="max-w-6xl mx-auto px-6 py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="h-14 overflow-hidden flex items-center">
              <img
                src={HEADER_LOGO_SRC}
                alt="Roma Studio"
                className="h-[84px] w-auto object-contain"
              />
            </div>
            <p className="text-xs text-[#121212]/70 leading-relaxed">
              Estratégia, Criatividade &amp; Performance.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-[#121212]/55 font-bold mb-3">
              Navegação
            </p>
            <a href="#inicio" className="block hover:text-[#C41212]">
              Início
            </a>
            <button
              type="button"
              onClick={() => openInterest('Contato via Rodapé')}
              className="block hover:text-[#C41212] cursor-pointer"
            >
              Tenho Interesse
            </button>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-[#121212]/55 font-bold mb-3">
              Serviços
            </p>
            {SERVICE_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateToService(item.index)}
                className="block hover:text-[#C41212] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-[#121212]/55 font-bold mb-3">
              Contato
            </p>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              className="block font-bold text-[#C41212] hover:underline"
            >
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setPoliciesOpen(true)}
              className="block text-[#121212]/70 hover:text-[#121212] cursor-pointer text-left"
            >
              Políticas da Agência
            </button>
          </div>
        </div>

        <div className="border-t border-[#121212]/10 py-6 px-6 max-w-6xl mx-auto flex flex-col sm:flex-row justify-between gap-2 text-xs text-[#121212]/60">
          <span>Roma Studio — © 2026 — Todos os direitos reservados.</span>
          <span>@studioromabr</span>
        </div>
      </footer>

      {/* MODAL TENHO INTERESSE */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#121212]/65 flex items-center justify-center p-4">
          <div className="bg-[#F6F2E9] border border-[#121212]/20 max-w-md w-full p-8 relative">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 text-[#121212]/60 hover:text-[#121212] cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-xs uppercase tracking-[0.22em] text-[#C41212] font-bold mb-2">
              Roma Studio
            </p>
            <h3 className="text-2xl font-extrabold text-[#121212] mb-2">
              Iniciar conversa
            </h3>
            <p className="text-sm text-[#121212]/70 mb-6">
              Preencha abaixo para direcionar seu atendimento no WhatsApp.
            </p>

            <form onSubmit={sendWhatsApp} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider font-bold mb-1.5">
                  Seu nome
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome completo"
                  className="w-full px-3.5 py-2.5 bg-[#EFE9DD] border border-[#121212]/20 text-sm focus:outline-none focus:border-[#C41212]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider font-bold mb-1.5">
                  Empresa ou Instagram
                </label>
                <input
                  type="text"
                  value={business}
                  onChange={(e) => setBusiness(e.target.value)}
                  placeholder="@empresa"
                  className="w-full px-3.5 py-2.5 bg-[#EFE9DD] border border-[#121212]/20 text-sm focus:outline-none focus:border-[#C41212]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider font-bold mb-1.5">
                  Serviço de interesse
                </label>
                <select
                  value={interestTopic}
                  onChange={(e) => setInterestTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#EFE9DD] border border-[#121212]/20 text-sm focus:outline-none focus:border-[#C41212]"
                >
                  <option value="Projeto Completo">Projeto Completo</option>
                  {SERVICE_NAV.map((item) => (
                    <option key={item.id} value={item.topic}>
                      {item.topic}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] text-[#121212]/65 leading-relaxed">
                Ao continuar, concorda com a nossa{' '}
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setPoliciesOpen(true);
                  }}
                  className="underline font-semibold text-[#121212] hover:text-[#C41212] cursor-pointer"
                >
                  Política de Privacidade e Termos
                </button>{' '}
                e autoriza o contacto inicial via WhatsApp.
              </p>

              <button
                type="submit"
                className="w-full py-3.5 bg-[#C41212] text-[#F6F2E9] text-sm font-bold hover:bg-[#9E0E0E] transition-colors cursor-pointer"
              >
                Continuar para o WhatsApp
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL POLÍTICAS DA AGÊNCIA */}
      {policiesOpen && (
        <div className="fixed inset-0 z-50 bg-[#121212]/65 flex items-center justify-center p-4">
          <div className="bg-[#F6F2E9] border border-[#121212]/20 max-w-xl w-full max-h-[85vh] overflow-y-auto p-8 relative space-y-4">
            <button
              type="button"
              onClick={() => setPoliciesOpen(false)}
              className="absolute top-5 right-5 text-[#121212]/60 hover:text-[#121212] cursor-pointer"
              aria-label="Fechar políticas"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-xs uppercase tracking-[0.22em] text-[#C41212] font-bold">
              Roma Studio
            </p>
            <h3 className="text-2xl font-extrabold text-[#121212]">
              Política de Privacidade e Termos de Uso
            </h3>

            <div className="space-y-3 text-xs sm:text-sm text-[#121212]/80 leading-relaxed">
              <p>
                <strong>1. Dados tratados:</strong> Este site não recolhe nem armazena
                senhas, fotografias de perfil, documentos sensíveis ou dados de
                cartão/pagamento. Os dados preenchidos no formulário (nome, empresa ou
                Instagram e serviço pretendido) são utilizados apenas para preparar a
                mensagem de contacto no WhatsApp.
              </p>
              <p>
                <strong>2. Direitos do titular (LGPD / GDPR):</strong> Pode solicitar a
                correção, atualização ou eliminação de informações partilhadas através do
                canal oficial <strong>studioromabr@gmail.com</strong> ou pelo Instagram{' '}
                <strong>@studioromabr</strong>.
              </p>
              <p>
                <strong>3. Propriedade intelectual:</strong> Todos os elementos visuais,
                marcas, textos e componentes apresentados pertencem à Roma Studio ou aos
                respetivos titulares, sendo proibida a reprodução não autorizada.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPoliciesOpen(false)}
              className="mt-2 px-6 py-3 bg-[#121212] text-[#F6F2E9] text-xs font-bold uppercase tracking-wider hover:bg-[#C41212] transition-colors cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;