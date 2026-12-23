import { useEffect, useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useSeo } from '../../hooks/useSeo';
import { updateSettings, uploadImages } from '../../lib/api';
import { optimizeImageFile, sanitizeUrl } from '../../lib/constants';

export function AdminSettings() {
  useSeo({ title: 'Paramètres — ISHAN Admin' });
  const { settings, refreshSettings, notify } = useStore();
  const logoRef = useRef<HTMLInputElement | null>(null);

  const [farmName, setFarmName] = useState(settings.farm_name);
  const [logoUrl, setLogoUrl] = useState<string | null>(settings.logo_url);
  const [phonePrimary, setPhonePrimary] = useState(settings.phone_primary);
  const [phoneSecondary, setPhoneSecondary] = useState(settings.phone_secondary || '');
  const [waPrimary, setWaPrimary] = useState(settings.whatsapp_primary);
  const [waSecondary, setWaSecondary] = useState(settings.whatsapp_secondary || '');
  const [location, setLocation] = useState(settings.location);
  const [deliveryInfo, setDeliveryInfo] = useState(settings.delivery_information);
  const [paymentsText, setPaymentsText] = useState(settings.payment_methods.join(', '));
  const [hours, setHours] = useState(settings.opening_hours || '');
  const [facebook, setFacebook] = useState(settings.social_links?.facebook || '');
  const [instagram, setInstagram] = useState(settings.social_links?.instagram || '');
  const [tiktok, setTiktok] = useState(settings.social_links?.tiktok || '');

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFarmName(settings.farm_name);
    setLogoUrl(settings.logo_url);
    setPhonePrimary(settings.phone_primary);
    setPhoneSecondary(settings.phone_secondary || '');
    setWaPrimary(settings.whatsapp_primary);
    setWaSecondary(settings.whatsapp_secondary || '');
    setLocation(settings.location);
    setDeliveryInfo(settings.delivery_information);
    setPaymentsText(settings.payment_methods.join(', '));
    setHours(settings.opening_hours || '');
    setFacebook(settings.social_links?.facebook || '');
    setInstagram(settings.social_links?.instagram || '');
    setTiktok(settings.social_links?.tiktok || '');
  }, [settings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    try {
      const optimized = await optimizeImageFile(file, 800, 0.9);
      const [url] = await uploadImages([optimized]);
      if (url) {
        setLogoUrl(url);
        notify('Logo importé. Cliquez sur Enregistrer pour publier.', 'success');
      }
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const methods = paymentsText
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
    if (methods.length === 0) {
      notify('Indiquez au moins un moyen de paiement.', 'error');
      return;
    }

    setSaving(true);
    try {
      await updateSettings({
        farm_name: farmName.trim(),
        logo_url: logoUrl,
        phone_primary: phonePrimary.trim(),
        phone_secondary: phoneSecondary.trim() || null,
        whatsapp_primary: waPrimary.trim(),
        whatsapp_secondary: waSecondary.trim() || null,
        location: location.trim(),
        payment_methods: methods,
        delivery_information: deliveryInfo.trim(),
        opening_hours: hours.trim() || null,
        social_links: {
          facebook: facebook.trim() || '',
          instagram: instagram.trim() || '',
          tiktok: tiktok.trim() || '',
        },
      });
      await refreshSettings();
      notify('Paramètres de la ferme mis à jour.', 'success');
    } catch (err: any) {
      notify(err.message || 'Erreur lors de la sauvegarde.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const safeLogo = sanitizeUrl(logoUrl);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16]">
          Paramètres de la ferme
        </h1>
        <p className="text-sm text-[#4A554E] mt-1">
          Toutes les modifications s’appliquent immédiatement sur l’ensemble de la boutique publique.
        </p>
      </div>

      {/* Identity & Logo */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-sans text-sm font-semibold text-[#141A16]">Identité et logo officiel</h2>

        <div>
          <label htmlFor="s-name" className="block text-xs font-medium text-[#4A554E] mb-1.5">
            Nom affiché *
          </label>
          <input
            id="s-name"
            type="text"
            required
            value={farmName}
            onChange={(e) => setFarmName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-[#4A554E] mb-1.5">
            Logo officiel (optionnel — l’identité typographique s’affiche par défaut)
          </span>
          <input ref={logoRef} type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-16 min-w-[160px] px-4 rounded-lg border border-[#E2E6DF] bg-[#F7F8F6] flex items-center justify-center">
              {safeLogo ? (
                <img
                  src={safeLogo}
                  alt={farmName}
                  className="max-h-12 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="font-display text-base font-semibold text-[#143D2B]">{farmName}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploadingLogo}
                onClick={() => logoRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E6DF] text-xs font-medium hover:bg-[#F7F8F6]"
              >
                <Camera className="w-3.5 h-3.5" />
                {uploadingLogo ? 'Importation...' : 'Importer le logo'}
              </button>
              {safeLogo && (
                <button
                  type="button"
                  onClick={() => setLogoUrl(null)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Retirer
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Contacts */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-sans text-sm font-semibold text-[#141A16]">Téléphones et WhatsApp</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="s-p1" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Téléphone principal *
            </label>
            <input
              id="s-p1"
              type="tel"
              required
              value={phonePrimary}
              onChange={(e) => setPhonePrimary(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm tabular-nums focus:outline-none focus:border-[#143D2B]"
            />
          </div>
          <div>
            <label htmlFor="s-p2" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Téléphone secondaire
            </label>
            <input
              id="s-p2"
              type="tel"
              value={phoneSecondary}
              onChange={(e) => setPhoneSecondary(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm tabular-nums focus:outline-none focus:border-[#143D2B]"
            />
          </div>
          <div>
            <label htmlFor="s-w1" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              WhatsApp principal *
            </label>
            <input
              id="s-w1"
              type="tel"
              required
              value={waPrimary}
              onChange={(e) => setWaPrimary(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm tabular-nums focus:outline-none focus:border-[#143D2B]"
            />
          </div>
          <div>
            <label htmlFor="s-w2" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              WhatsApp secondaire
            </label>
            <input
              id="s-w2"
              type="tel"
              value={waSecondary}
              onChange={(e) => setWaSecondary(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm tabular-nums focus:outline-none focus:border-[#143D2B]"
            />
          </div>
        </div>
      </section>

      {/* Location, Delivery & Payments */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-sans text-sm font-semibold text-[#141A16]">
          Adresse, livraison et paiements
        </h2>

        <div>
          <label htmlFor="s-loc" className="block text-xs font-medium text-[#4A554E] mb-1.5">
            Localisation *
          </label>
          <input
            id="s-loc"
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
          />
        </div>

        <div>
          <label htmlFor="s-del" className="block text-xs font-medium text-[#4A554E] mb-1.5">
            Informations de livraison *
          </label>
          <textarea
            id="s-del"
            rows={3}
            required
            value={deliveryInfo}
            onChange={(e) => setDeliveryInfo(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="s-pay" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Moyens de paiement (séparés par une virgule) *
            </label>
            <input
              id="s-pay"
              type="text"
              required
              value={paymentsText}
              onChange={(e) => setPaymentsText(e.target.value)}
              placeholder="NITA, AMANA, Espèces"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
            />
          </div>
          <div>
            <label htmlFor="s-hours" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Horaires d’ouverture (optionnel)
            </label>
            <input
              id="s-hours"
              type="text"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              placeholder="Ex. Lun–Sam : 8h00 – 18h00"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
            />
          </div>
        </div>
      </section>

      {/* Social Links */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-sans text-sm font-semibold text-[#141A16]">Réseaux sociaux (optionnel)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="s-fb" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Facebook
            </label>
            <input
              id="s-fb"
              type="url"
              value={facebook}
              onChange={(e) => setFacebook(e.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
            />
          </div>
          <div>
            <label htmlFor="s-ig" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Instagram
            </label>
            <input
              id="s-ig"
              type="url"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
            />
          </div>
          <div>
            <label htmlFor="s-tt" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              TikTok
            </label>
            <input
              id="s-tt"
              type="url"
              value={tiktok}
              onChange={(e) => setTiktok(e.target.value)}
              placeholder="https://tiktok.com/@..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || uploadingLogo}
          className="px-6 py-3 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] disabled:opacity-60"
        >
          {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
        </button>
      </div>
    </form>
  );
}
