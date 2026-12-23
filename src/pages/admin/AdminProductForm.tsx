import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Camera, Star, Trash2, Upload } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { useStore } from '../../context/StoreContext';
import { useSeo } from '../../hooks/useSeo';
import { createProduct, fetchAdminProducts, updateProduct, uploadImages } from '../../lib/api';
import { optimizeImageFile, SALE_UNIT_PRESETS } from '../../lib/constants';
import type { ProductStatus } from '../../types';

interface DraftImage {
  image_url: string;
  is_primary: boolean;
}

export function AdminProductForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { categories, notify } = useStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceIdxRef = useRef<number | null>(null);

  useSeo({ title: isEdit ? 'Modifier le produit — ISHAN Admin' : 'Nouveau produit — ISHAN Admin' });

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [breedOrSpecies, setBreedOrSpecies] = useState('');
  const [description, setDescription] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState('');
  const [size, setSize] = useState('');
  const [weight, setWeight] = useState('');
  const [characteristics, setCharacteristics] = useState('');

  const [priceOnRequest, setPriceOnRequest] = useState(false);
  const [price, setPrice] = useState('');
  const [saleUnit, setSaleUnit] = useState('unité');
  const [customUnit, setCustomUnit] = useState('');
  const [trackStock, setTrackStock] = useState(true);
  const [stockQuantity, setStockQuantity] = useState('1');
  const [status, setStatus] = useState<ProductStatus>('published');
  const [images, setImages] = useState<DraftImage[]>([]);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId),
    [categories, categoryId]
  );
  const isFish = selectedCategory?.slug === 'poissons-vivants';
  const isChick = selectedCategory?.slug === 'poussins';
  const isLivestock =
    selectedCategory?.slug === 'poules-et-volailles' ||
    selectedCategory?.slug === 'chevres' ||
    selectedCategory?.slug === 'vaches-et-bovins' ||
    !selectedCategory;

  useEffect(() => {
    if (!isEdit || !id) return;
    fetchAdminProducts()
      .then((list) => {
        const found = list.find((p) => p.id === id);
        if (!found) {
          notify('Produit introuvable.', 'error');
          navigate('/admin/produits');
          return;
        }
        setName(found.name);
        setCategoryId(found.category_id || '');
        setBreedOrSpecies(found.breed_or_species || '');
        setDescription(found.description || '');
        setAge(found.attributes?.age || '');
        setSex(found.attributes?.sex || '');
        setSize(found.attributes?.size || '');
        setWeight(found.attributes?.weight || '');
        setCharacteristics(found.attributes?.characteristics || '');
        setPriceOnRequest(found.price_on_request);
        setPrice(found.price !== null ? String(found.price) : '');
        if (SALE_UNIT_PRESETS.includes(found.sale_unit)) {
          setSaleUnit(found.sale_unit);
          setCustomUnit('');
        } else {
          setSaleUnit('__custom__');
          setCustomUnit(found.sale_unit);
        }
        setTrackStock(found.track_stock);
        setStockQuantity(found.stock_quantity !== null ? String(found.stock_quantity) : '');
        setStatus(found.status);
        setImages(
          (found.images || []).map((img) => ({
            image_url: img.image_url,
            is_primary: img.is_primary,
          }))
        );
      })
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate, notify]);

  const handleCategoryChange = (nextId: string) => {
    setCategoryId(nextId);
    const cat = categories.find((c) => c.id === nextId);
    if (!isEdit && cat?.slug === 'poissons-vivants') {
      setSaleUnit('poisson');
    } else if (!isEdit && cat?.slug === 'poussins') {
      setSaleUnit('poussin');
    } else if (!isEdit && cat?.slug === 'poules-et-volailles') {
      setSaleUnit('poule');
    } else if (!isEdit && (cat?.slug === 'chevres' || cat?.slug === 'vaches-et-bovins')) {
      setSaleUnit('animal');
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (rawFiles.length === 0) return;

    setUploading(true);
    try {
      const optimized = await Promise.all(rawFiles.map((f) => optimizeImageFile(f)));
      const urls = await uploadImages(optimized);
      const replaceIdx = replaceIdxRef.current;
      replaceIdxRef.current = null;

      if (replaceIdx !== null && urls[0]) {
        setImages((prev) =>
          prev.map((img, i) => (i === replaceIdx ? { ...img, image_url: urls[0] } : img))
        );
        notify('Photographie remplacée.', 'success');
      } else {
        setImages((prev) => {
          const hasPrimary = prev.some((i) => i.is_primary);
          const added = urls.map((url, idx) => ({
            image_url: url,
            is_primary: !hasPrimary && idx === 0,
          }));
          return [...prev, ...added].slice(0, 12);
        });
        notify(`${urls.length} photo${urls.length > 1 ? 's' : ''} importée${urls.length > 1 ? 's' : ''}.`, 'success');
      }
    } catch (err: any) {
      notify(err.message || 'Échec de l’importation.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const setPrimaryImage = (idx: number) => {
    setImages((prev) => prev.map((img, i) => ({ ...img, is_primary: i === idx })));
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((i) => i.is_primary)) {
        next[0] = { ...next[0], is_primary: true };
      }
      return next;
    });
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    setImages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalUnit = (saleUnit === '__custom__' ? customUnit : saleUnit).trim() || 'unité';
    const numericPrice = priceOnRequest ? null : price.trim() === '' ? null : Number(price);

    if (!priceOnRequest && (numericPrice === null || Number.isNaN(numericPrice) || numericPrice < 0)) {
      notify('Indiquez un prix en FCFA ou cochez « Prix sur demande ».', 'error');
      return;
    }

    const numericStock =
      !trackStock || stockQuantity.trim() === '' ? null : Math.max(0, parseInt(stockQuantity, 10));

    const payload = {
      name: name.trim(),
      category_id: categoryId || null,
      breed_or_species: breedOrSpecies.trim() || null,
      description: description.trim(),
      attributes: {
        age: age.trim() || undefined,
        sex: sex.trim() || undefined,
        size: size.trim() || undefined,
        weight: weight.trim() || undefined,
        characteristics: characteristics.trim() || undefined,
      },
      price: numericPrice,
      price_on_request: priceOnRequest,
      sale_unit: finalUnit,
      stock_quantity: numericStock,
      track_stock: trackStock,
      status,
      images: images.map((img, idx) => ({
        image_url: img.image_url,
        is_primary: img.is_primary,
        display_order: idx,
      })),
    };

    setSaving(true);
    try {
      if (isEdit && id) {
        await updateProduct(id, payload);
        notify('Produit mis à jour.', 'success');
      } else {
        await createProduct(payload);
        notify('Produit créé avec succès.', 'success');
      }
      navigate('/admin/produits');
    } catch (err: any) {
      notify(err.message || 'Erreur lors de l’enregistrement.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-sm text-[#68736C]">Chargement de la fiche produit...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/produits"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A554E] hover:text-[#143D2B] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour aux produits
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16]">
            {isEdit ? 'Modifier le produit' : 'Ajouter un produit'}
          </h1>
        </div>
      </div>

      {/* Photos (placed prominently first for smartphone convenience!) */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-sans text-sm font-semibold text-[#141A16]">Photographies</h2>
            <p className="text-xs text-[#68736C] mt-0.5">
              Importez ou prenez directement des photos depuis votre téléphone (JPG, PNG, WebP).
              Optimisation automatique avant envoi.
            </p>
          </div>
          <span className="text-xs text-[#68736C] tabular-nums shrink-0">{images.length}/12</span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          multiple
          onChange={handleFilesSelected}
          className="hidden"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {images.map((img, idx) => (
            <div
              key={`${img.image_url}-${idx}`}
              className={`border rounded-lg overflow-hidden bg-[#F7F8F6] flex flex-col ${
                img.is_primary ? 'border-[#143D2B] ring-1 ring-[#143D2B]' : 'border-[#E2E6DF]'
              }`}
            >
              <div className="relative aspect-square">
                <SafeImage src={img.image_url} alt={`Photo ${idx + 1}`} />
                {img.is_primary && (
                  <span className="absolute top-1.5 left-1.5 bg-[#143D2B] text-white text-[10px] font-medium px-1.5 py-0.5 rounded">
                    Principale
                  </span>
                )}
              </div>
              <div className="p-1.5 bg-white flex items-center justify-between gap-1 border-t border-[#E2E6DF]">
                <button
                  type="button"
                  onClick={() => setPrimaryImage(idx)}
                  className={`p-1 rounded ${
                    img.is_primary ? 'text-[#B08D44]' : 'text-[#68736C] hover:text-[#141A16]'
                  }`}
                  title="Définir comme photo principale"
                  aria-label="Définir comme principale"
                >
                  <Star className="w-3.5 h-3.5" fill={img.is_primary ? 'currentColor' : 'none'} />
                </button>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveImage(idx, -1)}
                    className="p-1 text-[#68736C] hover:text-[#141A16] disabled:opacity-30"
                    aria-label="Déplacer à gauche"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => moveImage(idx, 1)}
                    className="p-1 text-[#68736C] hover:text-[#141A16] disabled:opacity-30"
                    aria-label="Déplacer à droite"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      replaceIdxRef.current = idx;
                      fileInputRef.current?.click();
                    }}
                    className="p-1 text-[#68736C] hover:text-[#143D2B]"
                    title="Remplacer"
                    aria-label="Remplacer"
                  >
                    <Upload className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="p-1 text-[#68736C] hover:text-[#B91C1C]"
                    title="Supprimer"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {images.length < 12 && (
            <button
              type="button"
              disabled={uploading}
              onClick={() => {
                replaceIdxRef.current = null;
                fileInputRef.current?.click();
              }}
              className="aspect-square rounded-lg border-2 border-dashed border-[#CBD2C7] hover:border-[#143D2B] bg-[#F7F8F6] flex flex-col items-center justify-center gap-2 text-[#4A554E] hover:text-[#143D2B] transition-colors p-3 text-center"
            >
              <Camera className="w-6 h-6" strokeWidth={1.6} />
              <span className="text-xs font-medium">
                {uploading ? 'Envoi...' : 'Ajouter des photos'}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Main Information */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="font-sans text-sm font-semibold text-[#141A16]">Informations générales</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="p-name" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Nom du produit *
            </label>
            <input
              id="p-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Poule locale, Poussin Brahma, Tilapia vivant..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
            />
          </div>

          <div>
            <label htmlFor="p-cat" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Catégorie *
            </label>
            <select
              id="p-cat"
              required
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm bg-white focus:outline-none focus:border-[#143D2B]"
            >
              <option value="">Choisir une catégorie</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="p-breed" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              {isFish ? 'Espèce (optionnel)' : 'Race (optionnel)'}
            </label>
            <input
              id="p-breed"
              type="text"
              value={breedOrSpecies}
              onChange={(e) => setBreedOrSpecies(e.target.value)}
              placeholder={isFish ? 'Ex. Tilapia, Clarias...' : 'Ex. Locale, Goliath, Maradi...'}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
            />
          </div>
        </div>

        {/* Category-adapted optional fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {(isLivestock || isChick) && (
            <div>
              <label htmlFor="p-age" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Âge (optionnel)
              </label>
              <input
                id="p-age"
                type="text"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder={isChick ? 'Ex. 1 jour, 2 semaines...' : 'Ex. 6 mois, 2 ans...'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
              />
            </div>
          )}

          {isLivestock && (
            <div>
              <label htmlFor="p-sex" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Sexe (optionnel)
              </label>
              <input
                id="p-sex"
                type="text"
                value={sex}
                onChange={(e) => setSex(e.target.value)}
                placeholder="Ex. Mâle, Femelle, Mixte..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
              />
            </div>
          )}

          {isFish && (
            <>
              <div>
                <label htmlFor="p-size" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Taille (optionnel)
                </label>
                <input
                  id="p-size"
                  type="text"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  placeholder="Ex. Moyen, Grand..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>
              <div>
                <label htmlFor="p-weight" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Poids éventuel (optionnel)
                </label>
                <input
                  id="p-weight"
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="Ex. Environ 400 g"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>
            </>
          )}
        </div>

        <div>
          <label htmlFor="p-char" className="block text-xs font-medium text-[#4A554E] mb-1.5">
            Caractéristiques complémentaires (optionnel)
          </label>
          <input
            id="p-char"
            type="text"
            value={characteristics}
            onChange={(e) => setCharacteristics(e.target.value)}
            placeholder="Ex. Robe, gabarit, remarque utile..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
          />
        </div>

        <div>
          <label htmlFor="p-desc" className="block text-xs font-medium text-[#4A554E] mb-1.5">
            Description (optionnel)
          </label>
          <textarea
            id="p-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Décrivez le produit pour les acheteurs..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
          />
        </div>
      </section>

      {/* Price, Sale Unit & Stock */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-5 sm:p-6 space-y-5">
        <h2 className="font-sans text-sm font-semibold text-[#141A16]">Prix, unité et stock</h2>

        <label className="inline-flex items-center gap-2.5 text-sm text-[#141A16] cursor-pointer">
          <input
            type="checkbox"
            checked={priceOnRequest}
            onChange={(e) => setPriceOnRequest(e.target.checked)}
            className="accent-[#143D2B] w-4 h-4"
          />
          Afficher « Prix sur demande » (masquer le prix)
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!priceOnRequest && (
            <div>
              <label htmlFor="p-price" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Prix en FCFA *
              </label>
              <input
                id="p-price"
                type="number"
                min={0}
                step={50}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Ex. 5000"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm tabular-nums focus:outline-none focus:border-[#143D2B]"
              />
            </div>
          )}

          <div>
            <label htmlFor="p-unit" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Unité de vente *
            </label>
            <select
              id="p-unit"
              value={saleUnit}
              onChange={(e) => setSaleUnit(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm bg-white focus:outline-none focus:border-[#143D2B]"
            >
              {SALE_UNIT_PRESETS.map((u) => (
                <option key={u} value={u}>
                  À l’unité ({u})
                </option>
              ))}
              <option value="__custom__">Personnalisée (ex. lot de 10)...</option>
            </select>
            {saleUnit === '__custom__' && (
              <input
                type="text"
                required
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value)}
                placeholder="Ex. lot de 10 poussins"
                className="mt-2 w-full px-3.5 py-2 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
              />
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-[#E2E6DF] space-y-4">
          <label className="inline-flex items-center gap-2.5 text-sm text-[#141A16] cursor-pointer">
            <input
              type="checkbox"
              checked={trackStock}
              onChange={(e) => setTrackStock(e.target.checked)}
              className="accent-[#143D2B] w-4 h-4"
            />
            Contrôler activement le stock disponible (empêche de commander au-delà du stock)
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {trackStock && (
              <div>
                <label htmlFor="p-stock" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Quantité disponible
                </label>
                <input
                  id="p-stock"
                  type="number"
                  min={0}
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm tabular-nums focus:outline-none focus:border-[#143D2B]"
                />
              </div>
            )}

            <div>
              <label htmlFor="p-status" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                État de publication
              </label>
              <select
                id="p-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm bg-white focus:outline-none focus:border-[#143D2B]"
              >
                <option value="published">Publié (visible sur la boutique)</option>
                <option value="draft">Brouillon (masqué)</option>
                <option value="out_of_stock">Épuisé</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3">
        <Link
          to="/admin/produits"
          className="px-5 py-3 rounded-lg border border-[#E2E6DF] bg-white text-sm font-medium text-[#141A16] text-center hover:bg-[#F7F8F6]"
        >
          Annuler
        </Link>
        <button
          type="submit"
          disabled={saving || uploading}
          className="px-6 py-3 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] disabled:opacity-60"
        >
          {saving ? 'Enregistrement...' : isEdit ? 'Enregistrer les modifications' : 'Enregistrer le produit'}
        </button>
      </div>
    </form>
  );
}
