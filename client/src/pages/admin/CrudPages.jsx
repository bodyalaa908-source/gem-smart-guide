import AdminCrud from '../../components/admin/AdminCrud';
import ExhibitMedia from '../../components/admin/ExhibitMedia';
import { useTranslation } from 'react-i18next';
import { pick } from '../../lib/i18nHelpers';

const cat = (type) => ({ url: '/categories', params: { type, limit: 100 } });
const status = [{ value: 'draft', labelKey: 'admin.draft' }, { value: 'published', labelKey: 'admin.published' }, { value: 'archived', labelKey: 'admin.archived' }];
const locOpt = { url: '/locations', params: { limit: 100, all: 1 } };
const ordered = [{ value: 'order', label: 'fields.sort_order' }];

export function ExhibitsAdmin() {
  const { t } = useTranslation();
  return <AdminCrud title={t('admin.exhibits')} endpoint="/exhibits"
    sorts={[{ value: 'newest', label: 'fields.created_at' }, { value: 'popular', label: 'fields.view_count' }, { value: 'name', label: 'fields.name_en' }]}
    filters={[{ name: 'status', label: 'fields.status', options: status }, { name: 'category', label: 'fields.category_id', optionsFrom: { ...cat('exhibit'), valueKey: 'slug' } }]}
    columns={[{ key: 'name_en' }, { key: 'category_id', render: (r, l) => (r.category_en ? pick(r, 'category', l) : '—') }, { key: 'status', render: (r, l, t2) => t2(`admin.${r.status}`) }, { key: 'is_featured' }, { key: 'needs_verification' }, { key: 'view_count' }]}
    fields={[
      { name: 'slug', required: true }, { name: 'status', type: 'select', options: status, required: true, default: 'draft' },
      { name: 'name_en', required: true }, { name: 'name_ar', required: true },
      { name: 'category_id', type: 'select', numeric: true, optionsFrom: cat('exhibit') },
      { name: 'location_id', type: 'select', numeric: true, optionsFrom: locOpt },
      { name: 'period_en' }, { name: 'period_ar' },
      { name: 'description_en', type: 'textarea' }, { name: 'description_ar', type: 'textarea' },
      { name: 'significance_en', type: 'textarea' }, { name: 'significance_ar', type: 'textarea' },
      { name: 'is_featured', type: 'checkbox' }, { name: 'location_verified', type: 'checkbox' }, { name: 'needs_verification', type: 'checkbox', default: true },
    ]}
    extras={(row) => <ExhibitMedia exhibit={row} />} />;
}

export function FaqsAdmin() {
  const { t } = useTranslation();
  return <AdminCrud title={t('admin.faqs')} endpoint="/faqs" sorts={[...ordered, { value: 'newest', label: 'fields.created_at' }]}
    filters={[{ name: 'category_id', label: 'fields.category_id', optionsFrom: cat('faq') }]}
    columns={[{ key: 'question_en' }, { key: 'is_published' }, { key: 'needs_verification' }]}
    fields={[
      { name: 'category_id', type: 'select', numeric: true, required: true, optionsFrom: cat('faq'), wide: true },
      { name: 'question_en', type: 'textarea', rows: 2, required: true }, { name: 'question_ar', type: 'textarea', rows: 2, required: true },
      { name: 'answer_en', type: 'textarea', required: true }, { name: 'answer_ar', type: 'textarea', required: true },
      { name: 'sort_order', type: 'number', default: 0 }, { name: 'is_published', type: 'checkbox', default: true }, { name: 'needs_verification', type: 'checkbox' },
    ]} />;
}

export function FacilitiesAdmin() {
  const { t } = useTranslation();
  return <AdminCrud title={t('admin.facilities')} endpoint="/facilities" sorts={[{ value: 'name', label: 'fields.name_en' }, { value: 'newest', label: 'fields.created_at' }]}
    filters={[{ name: 'category_id', label: 'fields.category_id', optionsFrom: cat('facility') }]}
    columns={[{ key: 'name_en' }, { key: 'is_active' }, { key: 'needs_verification' }]}
    fields={[
      { name: 'slug', required: true }, { name: 'category_id', type: 'select', numeric: true, optionsFrom: cat('facility') },
      { name: 'name_en', required: true }, { name: 'name_ar', required: true },
      { name: 'location_id', type: 'select', numeric: true, optionsFrom: locOpt },
      { name: 'description_en', type: 'textarea' }, { name: 'description_ar', type: 'textarea' },
      { name: 'is_active', type: 'checkbox', default: true }, { name: 'needs_verification', type: 'checkbox', default: true },
    ]} />;
}

const locTypes = ['gallery', 'facility', 'entrance', 'outdoor', 'other'].map((v) => ({ value: v, label: v }));
export function LocationsAdmin() {
  const { t } = useTranslation();
  return <AdminCrud title={t('admin.locations')} endpoint="/locations" sorts={[{ value: 'name', label: 'fields.name_en' }, { value: 'newest', label: 'fields.created_at' }]}
    filters={[{ name: 'location_type', label: 'fields.location_type', options: locTypes }]}
    columns={[{ key: 'name_en' }, { key: 'location_type' }, { key: 'floor_label' }, { key: 'map_x' }, { key: 'map_y' }, { key: 'needs_verification' }]}
    fields={[
      { name: 'slug', required: true }, { name: 'location_type', type: 'select', options: locTypes, required: true, default: 'gallery' },
      { name: 'name_en', required: true }, { name: 'name_ar', required: true },
      { name: 'floor_label' }, { name: 'map_x', type: 'number', step: '0.1', min: 0, max: 100 }, { name: 'map_y', type: 'number', step: '0.1', min: 0, max: 100 },
      { name: 'description_en', type: 'textarea' }, { name: 'description_ar', type: 'textarea' },
      { name: 'is_active', type: 'checkbox', default: true }, { name: 'needs_verification', type: 'checkbox', default: true },
    ]} />;
}

export function InfoAdmin() {
  const { t } = useTranslation();
  return <AdminCrud title={t('admin.info')} endpoint="/visitor-info" sorts={ordered}
    columns={[{ key: 'info_key' }, { key: 'title_en' }, { key: 'needs_verification' }, { key: 'last_verified_at' }]}
    fields={[
      { name: 'info_key', required: true, lockOnEdit: true }, { name: 'sort_order', type: 'number', default: 0 },
      { name: 'title_en', required: true }, { name: 'title_ar', required: true },
      { name: 'content_en', type: 'textarea', rows: 6 }, { name: 'content_ar', type: 'textarea', rows: 6 },
      { name: 'needs_verification', type: 'checkbox', default: true, label: 'fields.needs_verification' },
    ]} />;
}

export function CategoriesAdmin() {
  const { t } = useTranslation();
  const types = ['exhibit', 'faq', 'facility'].map((v) => ({ value: v, label: v }));
  return <AdminCrud title={t('admin.categories')} endpoint="/categories" sorts={ordered.concat([{ value: 'name', label: 'fields.name_en' }])}
    filters={[{ name: 'type', label: 'fields.type', options: types }]}
    columns={[{ key: 'type' }, { key: 'slug' }, { key: 'name_en' }, { key: 'name_ar' }]}
    fields={[
      { name: 'type', type: 'select', options: types, required: true, default: 'exhibit', lockOnEdit: false },
      { name: 'slug', required: true }, { name: 'name_en', required: true }, { name: 'name_ar', required: true }, { name: 'sort_order', type: 'number', default: 0 },
    ]} />;
}

const signTypes = ['uniliteral', 'biliteral', 'triliteral', 'logogram', 'determinative', 'other'].map((v) => ({ value: v, label: v }));
const reviewStatus = [{ value: 'pending', label: 'pending' }, { value: 'verified', label: 'verified' }, { value: 'rejected', label: 'rejected' }];
export function DictionaryAdmin() {
  const { t } = useTranslation();
  return <AdminCrud title={t('admin.dictionary')} endpoint="/hieroglyphics/symbols" sorts={[{ value: 'code', label: 'fields.gardiner_code' }, { value: 'newest', label: 'fields.created_at' }]}
    filters={[{ name: 'sign_type', label: 'fields.sign_type', options: signTypes }, { name: 'review_status', label: 'fields.review_status', options: reviewStatus }]}
    columns={[{ key: 'gardiner_code' }, { key: 'sign_type' }, { key: 'transliteration' }, { key: 'description_en' }, { key: 'review_status' }]}
    fields={[
      { name: 'gardiner_code', required: true }, { name: 'sign_type', type: 'select', options: signTypes, required: true, default: 'uniliteral' },
      { name: 'transliteration' }, { name: 'unicode_char' },
      { name: 'meaning_en' }, { name: 'meaning_ar' }, { name: 'description_en' }, { name: 'description_ar' }, { name: 'reference', wide: true },
    ]} />;
}
