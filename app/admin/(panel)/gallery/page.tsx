import Image from 'next/image'
import { addCategoryAction, deleteCategoryAction, deleteGalleryAction, saveGalleryAction, toggleGalleryAction } from '@/app/actions/admin'
import { ActionForm, ConfirmButton } from '@/components/admin/action-form'
import { AdminPageHeader, Panel } from '@/components/admin/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { requireAdmin } from '@/lib/auth'
import { readDb } from '@/lib/db/store'
import { formatPrice } from '@/lib/utils/format'
import type { GalleryItem } from '@/types/database.types'

const selectClass = 'h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none'

function GalleryFields({ item, categories, currency }: { item?: GalleryItem; categories: string[]; currency: string }) {
  const p = item?.id ?? 'new'
  return (
    <>
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${p}-title`}>Title</Label>
          <Input id={`${p}-title`} name="title" defaultValue={item?.title} required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${p}-cat`}>Category</Label>
          <select id={`${p}-cat`} name="category" defaultValue={item?.category ?? categories[0]} className={selectClass} required>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor={`${p}-desc`}>Description</Label>
          <Textarea id={`${p}-desc`} name="description" rows={2} defaultValue={item?.description} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${p}-price`}>{`Starting price (${currency}, optional)`}</Label>
          <Input id={`${p}-price`} name="starting_price" type="number" min={0} step="any" defaultValue={item?.starting_price ?? ''} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${p}-img`}>{item ? 'Replace photo (optional)' : 'Photo'}</Label>
          <Input id={`${p}-img`} name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!item} />
        </div>
      </div>
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_published" defaultChecked={item?.is_published ?? true} className="size-4 accent-primary" />
          Published
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_featured" defaultChecked={item?.is_featured ?? false} className="size-4 accent-primary" />
          Featured on homepage
        </label>
      </div>
    </>
  )
}

export default async function GalleryAdminPage() {
  await requireAdmin()
  const { items, categories, currency, used } = await readDb((db) => ({
    items: db.gallery,
    categories: db.gallery_categories,
    currency: db.business_settings.currency,
    used: new Set(db.gallery.map((g) => g.category)),
  }))

  return (
    <>
      <AdminPageHeader title="Gallery" description="Upload designs, organise categories and choose what appears publicly." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Add a design" className="lg:col-span-2">
          <ActionForm action={saveGalleryAction} submitLabel="Upload design" pendingLabel="Uploading..." resetOnSuccess>
            <GalleryFields categories={categories} currency={currency} />
          </ActionForm>
        </Panel>
        <Panel title="Categories">
          <ul className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <li key={c} className="flex items-center gap-1 rounded-full border border-border pl-3 text-sm">
                {c}
                {used.has(c) ? (
                  <span className="px-3 text-xs text-muted-foreground">in use</span>
                ) : (
                  <ConfirmButton action={deleteCategoryAction} fields={{ category: c }} label="Remove" className="h-7 text-destructive" />
                )}
              </li>
            ))}
          </ul>
          <ActionForm action={addCategoryAction} submitLabel="Add category" variant="outline" resetOnSuccess>
            <Label htmlFor="new-cat" className="sr-only">
              New category
            </Label>
            <Input id="new-cat" name="category" placeholder="e.g. Kids Henna" required />
          </ActionForm>
        </Panel>
      </div>

      <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((g) => (
          <li key={g.id} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
            <div className="relative aspect-[4/3] bg-muted">
              <Image src={g.image_url} alt={g.title} fill className="object-cover" sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" />
              <div className="absolute left-3 top-3 flex gap-2">
                {!g.is_published && <span className="rounded-full bg-ink/80 px-2 py-0.5 text-xs text-white">Hidden</span>}
                {g.is_featured && <span className="rounded-full bg-gold px-2 py-0.5 text-xs text-forest">Featured</span>}
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div>
                <p className="font-medium">{g.title}</p>
                <p className="text-xs text-muted-foreground">
                  {g.category}
                  {g.starting_price != null && ` · from ${formatPrice(g.starting_price, currency)}`}
                </p>
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-1">
                <ConfirmButton action={toggleGalleryAction} fields={{ id: g.id, field: 'is_published' }} label={g.is_published ? 'Hide' : 'Publish'} />
                <ConfirmButton action={toggleGalleryAction} fields={{ id: g.id, field: 'is_featured' }} label={g.is_featured ? 'Unfeature' : 'Feature'} />
                <ConfirmButton
                  action={deleteGalleryAction}
                  fields={{ id: g.id }}
                  label="Delete"
                  confirmText="Delete this design and its photo permanently?"
                  className="text-destructive"
                />
              </div>
              <details>
                <summary className="cursor-pointer text-sm text-primary">Edit details</summary>
                <div className="pt-4">
                  <ActionForm action={saveGalleryAction} submitLabel="Save changes">
                    <GalleryFields item={g} categories={categories} currency={currency} />
                  </ActionForm>
                </div>
              </details>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
