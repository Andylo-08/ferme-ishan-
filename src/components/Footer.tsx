import { Link } from 'react-router-dom';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, extractPlusCode, normalizePhoneForTel, sanitizeUrl } from '../lib/constants';

export function Footer() {
  const { settings, categories } = useStore();
  const logoSrc = sanitizeUrl(settings.logo_url);
  const plusCode = extractPlusCode(settings.location);
  const year = new Date().getFullYear();

  const waDefaultMessage = `Bonjour ${settings.farm_name}, je souhaite obtenir des informations sur vos produits disponibles.`;

  return (
    <footer className="bg-[#143D2B] text-[#E8EDE9] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Identity & Location */}
          <div className="space-y-4">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={settings.farm_name}
                className="h-10 w-auto object-contain brightness-0 invert"
                referrerPolicy="no-referrer"
              />
            ) : (
              <p className="font-display text-xl font-semibold tracking-tight text-white">
                {settings.farm_name}
              </p>
            )}
            <p className="text-sm text-[#C7D3CB] leading-relaxed">
              Vente de poules, poussins, chèvres, vaches et poissons vivants auprès des particuliers,
              éleveurs, commerçants et acheteurs professionnels.
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(plusCode)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2.5 text-sm text-[#D7E0DA] hover:text-white transition-colors"
            >
              <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#C5A253]" />
              <span>{settings.location}</span>
            </a>
            {settings.opening_hours && (
              <p className="text-xs text-[#B6C5BB]">Horaires : {settings.opening_hours}</p>
            )}
          </div>

          {/* Categories */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-white mb-4">Catégories</h3>
            <ul className="space-y-2.5 text-sm text-[#C7D3CB]">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/boutique?categorie=${encodeURIComponent(cat.slug)}`}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/boutique" className="text-[#E2CFA0] hover:text-white transition-colors">
                  Voir toute la boutique
                </Link>
              </li>
            </ul>
          </div>

          {/* Contacts & WhatsApp */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-white mb-4">Contacts & WhatsApp</h3>
            <ul className="space-y-3 text-sm text-[#C7D3CB]">
              <li>
                <a
                  href={`tel:${normalizePhoneForTel(settings.phone_primary)}`}
                  className="inline-flex items-center gap-2 hover:text-white transition-colors tabular-nums"
                >
                  <Phone className="w-4 h-4 text-[#C5A253]" />
                  {settings.phone_primary}
                </a>
              </li>
              {settings.phone_secondary && (
                <li>
                  <a
                    href={`tel:${normalizePhoneForTel(settings.phone_secondary)}`}
                    className="inline-flex items-center gap-2 hover:text-white transition-colors tabular-nums"
                  >
                    <Phone className="w-4 h-4 text-[#C5A253]" />
                    {settings.phone_secondary}
                  </a>
                </li>
              )}
              <li className="pt-1">
                <a
                  href={buildWhatsAppUrl(settings.whatsapp_primary, waDefaultMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-white hover:text-[#E2CFA0] transition-colors tabular-nums"
                >
                  <MessageCircle className="w-4 h-4 text-[#C5A253]" />
                  WhatsApp {settings.whatsapp_primary}
                </a>
              </li>
              {settings.whatsapp_secondary && (
                <li>
                  <a
                    href={buildWhatsAppUrl(settings.whatsapp_secondary, waDefaultMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-white hover:text-[#E2CFA0] transition-colors tabular-nums"
                  >
                    <MessageCircle className="w-4 h-4 text-[#C5A253]" />
                    WhatsApp {settings.whatsapp_secondary}
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Payment & Commercial info */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-white mb-4">Informations commerciales</h3>
            <p className="text-sm text-[#C7D3CB] mb-3">
              Moyens de paiement acceptés :{' '}
              <span className="text-white font-medium">{settings.payment_methods.join(' · ')}</span>
            </p>
            <p className="text-xs text-[#B6C5BB] leading-relaxed mb-4">
              Les commandes s’effectuent via WhatsApp et sont confirmées manuellement par la ferme
              selon la disponibilité effective. Aucun paiement en ligne n’est prélevé sur ce site.
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#C7D3CB]">
              <Link to="/a-propos" className="hover:text-white transition-colors">
                À propos
              </Link>
              <Link to="/contact" className="hover:text-white transition-colors">
                Contact
              </Link>
              <Link to="/panier" className="hover:text-white transition-colors">
                Panier
              </Link>
            </div>
            {(settings.social_links?.facebook ||
              settings.social_links?.instagram ||
              settings.social_links?.tiktok) && (
              <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-white/10 text-xs text-[#C7D3CB]">
                {sanitizeUrl(settings.social_links.facebook) && (
                  <a
                    href={sanitizeUrl(settings.social_links.facebook)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white"
                  >
                    Facebook
                  </a>
                )}
                {sanitizeUrl(settings.social_links.instagram) && (
                  <a
                    href={sanitizeUrl(settings.social_links.instagram)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white"
                  >
                    Instagram
                  </a>
                )}
                {sanitizeUrl(settings.social_links.tiktok) && (
                  <a
                    href={sanitizeUrl(settings.social_links.tiktok)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white"
                  >
                    TikTok
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#B6C5BB]">
          <p>© {year} {settings.farm_name} — Niamey, Niger.</p>
          <Link to="/admin" className="hover:text-white transition-colors">
            Administration
          </Link>
        </div>
      </div>
    </footer>
  );
}
