import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { useSeo } from '../hooks/useSeo';
import { extractPlusCode, HERO_IMAGE_URL } from '../lib/constants';

export function AboutPage() {
  const { settings } = useStore();
  const plusCode = extractPlusCode(settings.location);

  useSeo({
    title: `À propos — ${settings.farm_name}`,
    description: `Présentation officielle de ${settings.farm_name}, située à Niamey, Niger, quartier Koubia (${plusCode}).`,
  });

  const activities = [
    { num: '01.', title: 'Poules', detail: 'Vente de poules de différentes races selon les disponibilités.' },
    { num: '02.', title: 'Poussins', detail: 'Vente de poussins de différentes races à l’unité ou en lot.' },
    { num: '03.', title: 'Chèvres', detail: 'Vente de chèvres pour les particuliers, éleveurs et acheteurs professionnels.' },
    { num: '04.', title: 'Vaches et bovins', detail: 'Vente individuelle de vaches et bovins selon les disponibilités.' },
    { num: '05.', title: 'Poissons vivants', detail: 'Vente de poissons vivants, commercialisés à l’unité.' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#B08D44] mb-3">Présentation</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A16] tracking-tight text-balance mb-5">
            À propos de {settings.farm_name}
          </h1>
          <p className="text-base text-[#4A554E] leading-relaxed mb-4">
            {settings.farm_name} est une entreprise d’élevage et de commercialisation implantée à
            Niamey, au Niger. Elle propose ses produits auprès des particuliers, des éleveurs, des
            commerçants et des acheteurs professionnels.
          </p>
          <p className="text-base text-[#4A554E] leading-relaxed mb-6">
            Les ventes peuvent porter sur une seule unité ou sur plusieurs unités selon le type de
            produit et les stocks disponibles. Les poissons sont proposés vivants et à l’unité.
          </p>
          <div className="flex items-start justify-between gap-3 text-sm text-[#141A16] bg-[#F7F8F6] border border-[#E2E6DF] rounded-xl p-4">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#143D2B] shrink-0 mt-0.5" />
              <span>{settings.location}</span>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(plusCode)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[#143D2B] hover:underline whitespace-nowrap shrink-0 mt-0.5"
            >
              Voir la carte
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[280px] rounded-xl overflow-hidden border border-[#E2E6DF]">
            <SafeImage
              src={HERO_IMAGE_URL}
              alt="Vue illustrative d’une ferme d’élevage au Sahel"
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-3 right-3 text-[11px] text-white/85 bg-black/40 px-2.5 py-0.5 rounded">
              Photographie d’illustration
            </span>
          </div>
        </div>
      </div>

      <section className="mt-16 sm:mt-24 pt-12 border-t border-[#E2E6DF]">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16] tracking-tight mb-8">
          Nos activités commerciales
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activities.map((act) => (
            <div key={act.num} className="bg-[#F7F8F6] border border-[#E2E6DF] rounded-xl p-6">
              <p className="text-xs font-semibold text-[#B08D44] tabular-nums mb-2">{act.num}</p>
              <h3 className="font-display text-xl font-semibold text-[#141A16] mb-2">{act.title}</h3>
              <p className="text-sm text-[#4A554E] leading-relaxed">{act.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link
            to="/boutique"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122]"
          >
            Consulter la boutique
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#E2E6DF] text-[#141A16] text-sm font-medium hover:bg-[#F7F8F6]"
          >
            Nous contacter
          </Link>
        </div>
      </section>
    </div>
  );
}
