import { useState } from 'react';
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { FarmLocationMap } from '../components/FarmLocationMap';
import { useStore } from '../context/StoreContext';
import { useSeo } from '../hooks/useSeo';
import { buildWhatsAppUrl, normalizePhoneForTel } from '../lib/constants';

export function ContactPage() {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [targetWa, setTargetWa] = useState(settings.whatsapp_primary);

  useSeo({
    title: `Contact — ${settings.farm_name}`,
    description: `Contactez ${settings.farm_name} à Niamey (quartier Koubia) par téléphone ou WhatsApp : ${settings.phone_primary}.`,
  });

  const waContacts = [settings.whatsapp_primary, settings.whatsapp_secondary].filter(Boolean) as string[];

  const composedText = [
    `Bonjour ${settings.farm_name},`,
    name.trim() ? `Je suis ${name.trim()}.` : '',
    message.trim() || 'Je souhaite obtenir des informations sur vos produits disponibles.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const waHref = buildWhatsAppUrl(targetWa || settings.whatsapp_primary, composedText);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="pb-8 border-b border-[#E2E6DF]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A16] tracking-tight">
          Contact
        </h1>
        <p className="text-sm sm:text-base text-[#4A554E] mt-2 max-w-2xl">
          Pour vérifier une disponibilité, demander un tarif ou convenir d’un retrait ou d’une
          livraison, joignez directement {settings.farm_name}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 mt-10">
        {/* Official Coordinates */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#F7F8F6] border border-[#E2E6DF] rounded-xl p-6 space-y-5">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#143D2B] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-sans text-sm font-semibold text-[#141A16]">Localisation</h2>
                <p className="text-sm text-[#4A554E] mt-1 leading-relaxed">{settings.location}</p>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E2E6DF] flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#143D2B] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-sans text-sm font-semibold text-[#141A16]">Téléphones</h2>
                <div className="mt-1.5 flex flex-col gap-1.5 text-sm">
                  <a
                    href={`tel:${normalizePhoneForTel(settings.phone_primary)}`}
                    className="text-[#143D2B] font-medium hover:underline tabular-nums"
                  >
                    {settings.phone_primary}
                  </a>
                  {settings.phone_secondary && (
                    <a
                      href={`tel:${normalizePhoneForTel(settings.phone_secondary)}`}
                      className="text-[#143D2B] font-medium hover:underline tabular-nums"
                    >
                      {settings.phone_secondary}
                    </a>
                  )}
                </div>
              </div>
            </div>

            {settings.opening_hours && (
              <div className="pt-5 border-t border-[#E2E6DF] flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#143D2B] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-sans text-sm font-semibold text-[#141A16]">Horaires</h2>
                  <p className="text-sm text-[#4A554E] mt-1">{settings.opening_hours}</p>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E2E6DF] rounded-xl p-6 space-y-3 text-sm text-[#4A554E]">
            <h2 className="font-sans text-sm font-semibold text-[#141A16]">Livraison & paiement</h2>
            <p className="leading-relaxed">{settings.delivery_information}</p>
            <p>
              Moyens de paiement acceptés :{' '}
              <span className="font-medium text-[#141A16]">{settings.payment_methods.join(' · ')}</span>
            </p>
          </div>
        </div>

        {/* Direct WhatsApp Message Composer */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-[#E2E6DF] rounded-xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#141A16]">
              Envoyer un message sur WhatsApp
            </h2>
            <p className="text-sm text-[#4A554E]">
              Préparez votre message ci-dessous puis ouvrez WhatsApp pour l’envoyer directement à notre
              équipe.
            </p>

            {waContacts.length > 1 && (
              <div>
                <label className="block text-xs font-medium text-[#4A554E] mb-2">
                  Numéro WhatsApp de destination
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {waContacts.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setTargetWa(num)}
                      className={`px-4 py-2.5 rounded-lg border text-sm font-medium tabular-nums text-left transition-colors ${
                        targetWa === num
                          ? 'border-[#143D2B] bg-[#F7F8F6] text-[#143D2B]'
                          : 'border-[#E2E6DF] text-[#4A554E] hover:bg-[#F7F8F6]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="contact-name" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Votre nom (optionnel)
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex. Moussa Ibrahim"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
              />
            </div>

            <div>
              <label htmlFor="contact-msg" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Votre message
              </label>
              <textarea
                id="contact-msg"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Indiquez les produits, races ou quantités qui vous intéressent..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
              />
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Ouvrir WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Interactive Google Maps Location */}
      <section className="mt-12 sm:mt-16 pt-10 border-t border-[#E2E6DF]">
        <div className="mb-5">
          <h2 className="font-display text-2xl font-semibold text-[#141A16]">
            Nous trouver à Niamey
          </h2>
          <p className="text-sm text-[#4A554E] mt-1">
            {settings.location}
          </p>
        </div>
        <FarmLocationMap farmName={settings.farm_name} location={settings.location} />
      </section>
    </div>
  );
}
