import { useRef, useState } from 'react';
import { Camera, Edit3, Plus, Trash2, X } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { useStore } from '../../context/StoreContext';
import { useSeo } from '../../hooks/useSeo';
import { createCategory, deleteCategory, updateCategory, uploadImages } from '../../lib/api';
import { optimizeImageFile } from '../../lib/constants';
import type { Category } from '../../types';

export function AdminCategories() {
  useSeo({ title: 'Catégories — ISHAN Admin' });
  const { categories, refreshCategories, notify } = useStore();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [isIllustrative, setIsIllustrative] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setImage(null);
    setIsIllustrative(false);
  };

  const startEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setImage(cat.image || null);
    setIsIllustrative(Boolean(cat.is_illustrative));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const optimized = await optimizeImageFile(file);
      const [url] = await uploadImages([optimized]);
      if (url) {
        setImage(url);
        setIsIllustrative(false);
        notify('Image importée.', 'success');
      }
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setSaving(true);
    try {
      if (editing) {
        await updateCategory(editing.id, {
          name: name.trim(),
          description: description.trim() || null,
          image,
          is_illustrative: isIllustrative,
        });
        notify('Catégorie mise à jour.', 'success');
      } else {
        await createCategory({
          name: name.trim(),
          description: description.trim() || null,
          image,
          is_illustrative: isIllustrative,
        });
        notify('Catégorie créée.', 'success');
      }
      await refreshCategories();
      resetForm();
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCategory(id);
      await refreshCategories();
      setConfirmDeleteId(null);
      notify('Catégorie supprimée.', 'neutral');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16]">Catégories</h1>
        <p className="text-sm text-[#4A554E] mt-1">
          Les cinq catégories principales sont préconfigurées. Vous pouvez les modifier, remplacer leurs
          images par vos vraies photos ou en ajouter de nouvelles.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#E2E6DF] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-sm font-semibold text-[#141A16]">
              {editing ? `Modifier « ${editing.name} »` : 'Nouvelle catégorie'}
            </h2>
            {editing && (
              <button type="button" onClick={resetForm} className="text-xs text-[#68736C] hover:text-[#141A16]">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div>
            <label htmlFor="cat-name" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Nom *
            </label>
            <input
              id="cat-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Pintades, Moutons..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
            />
          </div>

          <div>
            <label htmlFor="cat-desc" className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Description (optionnel)
            </label>
            <textarea
              id="cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#4A554E] mb-1.5">Image</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            {image && (
              <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-[#E2E6DF] mb-2">
                <SafeImage src={image} alt={name || 'Catégorie'} />
              </div>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E6DF] text-xs font-medium hover:bg-[#F7F8F6]"
              >
                <Camera className="w-3.5 h-3.5" />
                {uploading ? 'Importation...' : image ? 'Changer l’image' : 'Importer une image'}
              </button>
              {image && (
                <button
                  type="button"
                  onClick={() => setImage(null)}
                  className="text-xs text-[#B91C1C] hover:underline"
                >
                  Retirer
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || uploading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] disabled:opacity-60"
          >
            {!editing && <Plus className="w-4 h-4" />}
            {saving ? 'Enregistrement...' : editing ? 'Mettre à jour' : 'Ajouter la catégorie'}
          </button>
        </form>

        {/* List */}
        <div className="lg:col-span-7 space-y-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white border border-[#E2E6DF] rounded-xl p-4 flex items-center gap-4"
            >
              <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F7F8F6] border border-[#E2E6DF] shrink-0">
                <SafeImage src={cat.image} alt={cat.name} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#141A16] truncate">{cat.name}</p>
                {cat.description && (
                  <p className="text-xs text-[#68736C] line-clamp-2 mt-0.5">{cat.description}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(cat)}
                  className="p-2 rounded-lg border border-[#E2E6DF] text-[#143D2B] hover:bg-[#F7F8F6]"
                  aria-label={`Modifier ${cat.name}`}
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {confirmDeleteId === cat.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDelete(cat.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-medium"
                    >
                      Supprimer
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-1.5 py-1.5 text-xs text-[#68736C]"
                    >
                      Non
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(cat.id)}
                    className="p-2 rounded-lg border border-[#E2E6DF] text-[#B91C1C] hover:bg-[#FEF2F2]"
                    aria-label={`Supprimer ${cat.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
