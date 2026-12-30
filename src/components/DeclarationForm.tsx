import { FileText, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ORIG_CATALOG,
  ORIG_CLEAN_CUSTOMS,
  ORIG_HS_CATALOG,
  ORIG_HS_CHAPTERS,
  ORIG_TOOLTIPS,
} from '../data/origCatalogs';
import type { Declaration, DeclarationItem, FocusedField } from '../types';
import { extractIsoCode, formatNum, normalizeFa, parseNum, toEnDigits } from '../utils/format';
import { FieldTooltip } from './FieldTooltip';
import { SearchableSelect } from './SearchableSelect';

interface DeclarationFormProps {
  declaration: Declaration;
  draftItem: DeclarationItem;
  editingIndex: number;
  highlightedKeys?: Set<string>;
  focusedField?: FocusedField;
  hideIntro?: boolean;
  showPrintPreview?: boolean;
  onTogglePrintPreview?: () => void;
  onFieldFocus?: (field: FocusedField) => void;
  onFieldClear?: (scope: 'header' | 'item', key: string, label: string) => void;
  onHeaderChange: (key: keyof Declaration, value: string) => void;
  onItemChange: (key: keyof DeclarationItem, value: string) => void;
  onCommitItem: () => void;
  onCancelEdit: () => void;
  onEditItem: (index: number) => void;
  onDeleteItem: (index: number) => void;
}

const INPUT_CLS =
  'w-full h-8 px-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-[#1D70B8] focus:ring-1 focus:ring-[#1D70B8]/30';
const TEXTAREA_CLS =
  'w-full min-h-[60px] p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#1D70B8] focus:ring-1 focus:ring-[#1D70B8]/30 resize-y';
const DISABLED_CLS =
  'w-full h-8 px-2 text-xs rounded border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 cursor-not-allowed';

export function DeclarationForm({
  declaration: d,
  draftItem: it,
  editingIndex,
  highlightedKeys,
  focusedField,
  hideIntro = false,
  showPrintPreview = false,
  onTogglePrintPreview,
  onFieldFocus,
  onFieldClear,
  onHeaderChange,
  onItemChange,
  onCommitItem,
  onCancelEdit,
  onEditItem,
  onDeleteItem,
}: DeclarationFormProps) {
  const [hsOpen, setHsOpen] = useState(false);

  const totalValue = useMemo(
    () => d.items.reduce((sum, row) => sum + parseNum(row.itemValue), 0) || parseNum(it.itemValue),
    [d.items, it.itemValue]
  );

  const hsChapter = useMemo(() => {
    const code = toEnDigits(it.commodityCode).replace(/\D/g, '').slice(0, 2);
    return code && ORIG_HS_CHAPTERS[code] ? ORIG_HS_CHAPTERS[code] : '';
  }, [it.commodityCode]);

  const hsMatches = useMemo(() => {
    const q = normalizeFa(it.commodityCode);
    if (!q) return ORIG_HS_CATALOG.slice(0, 25);
    return ORIG_HS_CATALOG.filter(
      (h) => h.code.includes(toEnDigits(q).replace(/\D/g, '') || '___') || normalizeFa(h.fa).includes(q) || normalizeFa(h.en).includes(q)
    ).slice(0, 25);
  }, [it.commodityCode]);

  const hl = (key: string) =>
    highlightedKeys?.has(key) ? 'ring-2 ring-emerald-500/60 rounded p-0.5 -m-0.5 bg-emerald-50/40 dark:bg-emerald-950/20' : '';

  const renderLabel = (label: string, htmlFor?: string, tooltipKey?: string, isDisabled = false) => (
    <label
      htmlFor={htmlFor}
      className={`block text-[11px] font-semibold mb-1 truncate ${
        isDisabled ? 'text-slate-400 dark:text-slate-500 font-normal' : 'text-slate-700 dark:text-slate-200'
      }`}
    >
      <span>{label}</span>
      {!isDisabled && tooltipKey && ORIG_TOOLTIPS[tooltipKey] && (
        <FieldTooltip label={label} text={ORIG_TOOLTIPS[tooltipKey]} />
      )}
    </label>
  );

  const focusTag = (scope: 'header' | 'item', key: string) =>
    focusedField?.scope === scope && focusedField?.key === key ? (
      <div className="mt-0.5 text-[10px] text-[#1D70B8] dark:text-blue-400">مقصد فعال گفتار</div>
    ) : null;

  const focusHeader = (key: keyof Declaration, label: string) => () => onFieldFocus?.({ scope: 'header', key, label });
  const focusItem = (key: keyof DeclarationItem, label: string) => () => onFieldFocus?.({ scope: 'item', key, label });

  const handleHeaderText = (key: keyof Declaration, label: string, nextVal: string) => {
    const prevVal = String(d[key] ?? '');
    onHeaderChange(key, nextVal);
    if (nextVal.trim() === '' && prevVal.trim() !== '') {
      onFieldClear?.('header', key, label);
    }
  };

  const handleItemText = (key: keyof DeclarationItem, label: string, nextVal: string) => {
    const prevVal = String(it[key] ?? '');
    onItemChange(key, nextVal);
    if (nextVal.trim() === '' && prevVal.trim() !== '') {
      onFieldClear?.('item', key, label);
    }
  };

  return (
    <div className="space-y-3">
      {/* Intro + Official A4 Preview button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {hideIntro ? (
          <span />
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            فرم یکپارچه اظهارنامه صادراتی (epl template) · روی آیکون «؟» کنار فیلدها برای مشاهده راهنمای گمرکی کلیک کنید. فیلدهای خط‌چین غیرفعال هستند و در آزمون ارزیابی نمی‌شوند.
          </p>
        )}
        {onTogglePrintPreview && (
          <button
            type="button"
            onClick={onTogglePrintPreview}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#1D70B8] hover:text-[#0F3A60] dark:hover:text-blue-300 transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{showPrintPreview ? 'بستن پیش‌نمایش رسمی A4' : 'پیش‌نمایش رسمی A4'}</span>
          </button>
        )}
      </div>

      {/* Main Unified EPL Form Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
        {/* Top Row: transportType | productionProvince | exportType | topNotes */}
        <div className="p-3.5 bg-slate-50/60 dark:bg-slate-800/30 rounded-t-lg">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className={`lg:col-span-3 ${hl('header.transportType')}`}>
              {renderLabel('نوع حمل', 'f_transportType', 'transportType')}
              <SearchableSelect
                id="f_transportType"
                value={d.transportType}
                options={ORIG_CATALOG.transportTypes}
                onFocus={focusHeader('transportType', 'نوع حمل')}
                onChange={(v) => onHeaderChange('transportType', v)}
                onClear={() => onFieldClear?.('header', 'transportType', 'نوع حمل')}
              />
              {focusTag('header', 'transportType')}
            </div>

            <div className={`lg:col-span-3 ${hl('header.productionProvince')}`}>
              {renderLabel('استان مبدأ تولید کالا', 'f_productionProvince', 'productionProvince')}
              <SearchableSelect
                id="f_productionProvince"
                value={d.productionProvince}
                options={ORIG_CATALOG.provinces}
                onFocus={focusHeader('productionProvince', 'استان مبدأ تولید کالا')}
                onChange={(v) => onHeaderChange('productionProvince', v)}
                onClear={() => onFieldClear?.('header', 'productionProvince', 'استان مبدأ تولید کالا')}
              />
              {focusTag('header', 'productionProvince')}
            </div>

            <div className={`lg:col-span-4 ${hl('header.exportType')}`}>
              {renderLabel('نوع صادرات', 'f_exportType', 'exportType')}
              <SearchableSelect
                id="f_exportType"
                value={d.exportType}
                options={ORIG_CATALOG.exportTypes}
                onFocus={focusHeader('exportType', 'نوع صادرات')}
                onChange={(v) => onHeaderChange('exportType', v)}
                onClear={() => onFieldClear?.('header', 'exportType', 'نوع صادرات')}
              />
              {focusTag('header', 'exportType')}
            </div>

            <div className={`lg:col-span-2 ${hl('header.topNotes')}`}>
              {renderLabel('توضیحات', 'f_topNotes')}
              <div className="relative">
                <input
                  id="f_topNotes"
                  type="text"
                  value={d.topNotes}
                  onFocus={focusHeader('topNotes', 'توضیحات')}
                  onChange={(e) => handleHeaderText('topNotes', 'توضیحات', e.target.value)}
                  placeholder="اختیاری"
                  className={`${INPUT_CLS} ${d.topNotes ? 'pl-6' : ''}`}
                />
                {d.topNotes && (
                  <button
                    type="button"
                    aria-label="پاک کردن توضیحات"
                    title="پاک کردن توضیحات (و حذف از متن صوتی)"
                    onClick={() => handleHeaderText('topNotes', 'توضیحات', '')}
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 p-0.5 rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              {focusTag('header', 'topNotes')}
            </div>
          </div>
        </div>

        {/* Row 2: 1. Exporter (5) | 2,3,4,5,6,7,8,9 (7) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 dark:divide-slate-800">
          <div className="lg:col-span-5 p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold text-[#0F3A60] dark:text-blue-300">
              ۱. صادرکننده <span className="font-normal text-slate-400">(فقط شناسه ملی فعال است)</span>
            </h3>
            <div className={hl('header.exporterCode')}>
              {renderLabel('شناسه ملی صادرکننده', 'f_exporterCode', 'exporterCode')}
              <div className="relative">
                <input
                  id="f_exporterCode"
                  type="text"
                  dir="ltr"
                  value={d.exporterCode}
                  onFocus={focusHeader('exporterCode', 'شناسه ملی صادرکننده')}
                  onChange={(e) => handleHeaderText('exporterCode', 'شناسه ملی صادرکننده', e.target.value)}
                  placeholder="مثلاً 10102845610"
                  className={`${INPUT_CLS} font-mono text-left ${d.exporterCode ? 'pr-6' : ''}`}
                />
                {d.exporterCode && (
                  <button
                    type="button"
                    aria-label="پاک کردن شناسه ملی صادرکننده"
                    onClick={() => handleHeaderText('exporterCode', 'شناسه ملی صادرکننده', '')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              {focusTag('header', 'exporterCode')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                {renderLabel('نام صادرکننده (غیرفعال)', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
              <div>
                {renderLabel('آدرس صادرکننده (غیرفعال)', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-3.5 bg-slate-50/40 dark:bg-slate-800/20">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className={`sm:col-span-2 ${hl('header.customsHeader')}`}>
                {renderLabel('۲. اظهارنامه / الف: گمرک', 'f_customsHeader', 'customsHeader')}
                <SearchableSelect
                  id="f_customsHeader"
                  value={d.customsHeader}
                  options={ORIG_CLEAN_CUSTOMS}
                  placeholder="انتخاب گمرک اظهارنامه..."
                  onFocus={focusHeader('customsHeader', '۲. اظهارنامه / الف: گمرک')}
                  onChange={(v) => onHeaderChange('customsHeader', v)}
                  onClear={() => onFieldClear?.('header', 'customsHeader', '۲. اظهارنامه / الف: گمرک')}
                />
                {focusTag('header', 'customsHeader')}
              </div>
              <div>
                {renderLabel('۳. برگه‌ها / ۴. فهرست‌ها', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
              <div className={hl('header.itemCount')}>
                {renderLabel('۵. اقلام', 'f_itemCount', 'itemCount')}
                <div className="relative">
                  <input
                    id="f_itemCount"
                    type="text"
                    dir="ltr"
                    value={d.itemCount}
                    onFocus={focusHeader('itemCount', '۵. اقلام')}
                    onChange={(e) => handleHeaderText('itemCount', '۵. اقلام', e.target.value)}
                    placeholder="مثلاً 1"
                    className={`${INPUT_CLS} font-mono text-left ${d.itemCount ? 'pr-6' : ''}`}
                  />
                  {d.itemCount && (
                    <button
                      type="button"
                      aria-label="پاک کردن تعداد اقلام"
                      onClick={() => handleHeaderText('itemCount', '۵. اقلام', '')}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {focusTag('header', 'itemCount')}
              </div>
              <div className={hl('header.totalPackages')}>
                {renderLabel('۶. کل بسته‌ها', 'f_totalPackages', 'totalPackages')}
                <div className="relative">
                  <input
                    id="f_totalPackages"
                    type="text"
                    dir="ltr"
                    value={d.totalPackages}
                    onFocus={focusHeader('totalPackages', '۶. کل بسته‌ها')}
                    onChange={(e) => handleHeaderText('totalPackages', '۶. کل بسته‌ها', e.target.value)}
                    placeholder="مثلاً 20"
                    className={`${INPUT_CLS} font-mono text-left ${d.totalPackages ? 'pr-6' : ''}`}
                  />
                  {d.totalPackages && (
                    <button
                      type="button"
                      aria-label="پاک کردن کل بسته‌ها"
                      onClick={() => handleHeaderText('totalPackages', '۶. کل بسته‌ها', '')}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {focusTag('header', 'totalPackages')}
              </div>
              <div>
                {renderLabel('۷. عطف / ۸. کارگزار / ۹. تسویه', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: 14. Representative (5) | 10, 11, 15, 16, 12/13, 17 (7) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 dark:divide-slate-800">
          <div className="lg:col-span-5 p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold text-[#0F3A60] dark:text-blue-300">
              ۱۴. نماینده اظهارکننده <span className="font-normal text-slate-400">(فقط شناسه ملی فعال است)</span>
            </h3>
            <div className={hl('header.representativeCode')}>
              {renderLabel('شناسه / کد ملی نماینده (۱۰ رقم)', 'f_representativeCode', 'representativeCode')}
              <input
                id="f_representativeCode"
                type="text"
                dir="ltr"
                maxLength={10}
                value={d.representativeCode}
                onFocus={focusHeader('representativeCode', 'شناسه / کد ملی نماینده')}
                onChange={(e) => handleHeaderText('representativeCode', 'شناسه / کد ملی نماینده', e.target.value)}
                placeholder="مثلاً 0079145231"
                className={`${INPUT_CLS} font-mono text-left`}
              />
              {focusTag('header', 'representativeCode')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                {renderLabel('نام نماینده (غیرفعال)', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
              <div>
                {renderLabel('آدرس نماینده (غیرفعال)', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                {renderLabel('۱۰. کشور مبدأ / مقصد', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
              <div className={hl('header.tradingCountry')}>
                {renderLabel('۱۱. کد کشور طرف معامله', 'f_tradingCountry', 'tradingCountry')}
                <SearchableSelect
                  id="f_tradingCountry"
                  value={d.tradingCountry}
                  options={ORIG_CATALOG.countries}
                  onFocus={focusHeader('tradingCountry', '۱۱. کد کشور طرف معامله')}
                  onChange={(v) => onHeaderChange('tradingCountry', v)}
                  onClear={() => onFieldClear?.('header', 'tradingCountry', '۱۱. کد کشور طرف معامله')}
                />
                {focusTag('header', 'tradingCountry')}
              </div>
              <div className={hl('header.exportingCountry')}>
                {renderLabel('۱۵. کشور صادرکننده', 'f_exportingCountry', 'exportingCountry')}
                <SearchableSelect
                  id="f_exportingCountry"
                  value={d.exportingCountry}
                  options={ORIG_CATALOG.countries}
                  onFocus={focusHeader('exportingCountry', '۱۵. کشور صادرکننده')}
                  onChange={(v) => onHeaderChange('exportingCountry', v)}
                  onClear={() => onFieldClear?.('header', 'exportingCountry', '۱۵. کشور صادرکننده')}
                />
                {focusTag('header', 'exportingCountry')}
              </div>
              <div className={hl('header.destinationCountry')}>
                {renderLabel('۱۶. کشور مقصد', 'f_destinationCountry', 'destinationCountry')}
                <SearchableSelect
                  id="f_destinationCountry"
                  value={d.destinationCountry}
                  options={ORIG_CATALOG.countries}
                  onFocus={focusHeader('destinationCountry', '۱۶. کشور مقصد')}
                  onChange={(v) => onHeaderChange('destinationCountry', v)}
                  onClear={() => onFieldClear?.('header', 'destinationCountry', '۱۶. کشور مقصد')}
                />
                {focusTag('header', 'destinationCountry')}
              </div>
              <div>
                {renderLabel('۱۲. اجزاء ارزش / ۱۳. کد گواهی', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
              <div>
                {renderLabel('۱۷. کشور مقصد (خودکار از ۱۶)', undefined, undefined, true)}
                <input
                  disabled
                  value={d.destinationCountry ? `${extractIsoCode(d.destinationCountry)} · ${d.destinationCountry}` : ''}
                  placeholder="تکمیل خودکار"
                  className={DISABLED_CLS}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Row 4: 18, 20, 22, 24, 25, 27, paymentMethod, 28, 29, 30 */}
        <div className="p-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={hl('header.entryVehicleNationality')}>
              {renderLabel('۱۸. ملیت وسیله حمل', 'f_entryVehicleNationality', 'entryVehicleNationality')}
              <SearchableSelect
                id="f_entryVehicleNationality"
                value={d.entryVehicleNationality}
                options={ORIG_CATALOG.vehicleNationalities}
                onFocus={focusHeader('entryVehicleNationality', '۱۸. ملیت وسیله حمل')}
                onChange={(v) => onHeaderChange('entryVehicleNationality', v)}
              />
            </div>
            <div className={hl('header.entryVehicleIdentity')}>
              {renderLabel('۱۸. هویت وسیله حمل', 'f_entryVehicleIdentity', 'entryVehicleIdentity')}
              <input
                id="f_entryVehicleIdentity"
                type="text"
                dir="ltr"
                value={d.entryVehicleIdentity}
                onFocus={focusHeader('entryVehicleIdentity', '۱۸. هویت وسیله حمل')}
                onChange={(e) => handleHeaderText('entryVehicleIdentity', '۱۸. هویت وسیله حمل', e.target.value)}
                className={`${INPUT_CLS} font-mono text-left`}
              />
            </div>
            <div className={hl('header.deliveryTerms')}>
              {renderLabel('۲۰. شرایط تحویل (اینکوترمز)', 'f_deliveryTerms', 'deliveryTerms')}
              <SearchableSelect
                id="f_deliveryTerms"
                value={d.deliveryTerms}
                options={ORIG_CATALOG.deliveryTerms}
                dir="ltr"
                onFocus={focusHeader('deliveryTerms', '۲۰. شرایط تحویل (اینکوترمز)')}
                onChange={(v) => onHeaderChange('deliveryTerms', v)}
              />
            </div>
            <div>
              {renderLabel('نرخ مبنای محاسبه (غیرفعال)', undefined, undefined, true)}
              <input disabled value={d.calculationRateBasis || 'مرکز مبادله'} className={DISABLED_CLS} />
            </div>

            <div className={hl('header.currency')}>
              {renderLabel('۲۲. ارز', 'f_currency', 'currency')}
              <SearchableSelect
                id="f_currency"
                value={d.currency}
                options={ORIG_CATALOG.currencies}
                dir="ltr"
                onFocus={focusHeader('currency', '۲۲. ارز')}
                onChange={(v) => onHeaderChange('currency', v)}
              />
            </div>
            <div>
              {renderLabel('۲۴. ارزش کل فاکتور (خودکار)', undefined, undefined, true)}
              <input disabled dir="ltr" value={formatNum(totalValue)} className={`${DISABLED_CLS} font-mono text-left`} />
            </div>
            <div className={hl('header.borderTransportMode')}>
              {renderLabel('۲۵. نحوه حمل در مرز', 'f_borderTransportMode', 'borderTransportMode')}
              <SearchableSelect
                id="f_borderTransportMode"
                value={d.borderTransportMode}
                options={ORIG_CATALOG.borderTransportModes}
                onFocus={focusHeader('borderTransportMode', '۲۵. نحوه حمل در مرز')}
                onChange={(v) => onHeaderChange('borderTransportMode', v)}
              />
            </div>
            <div className={hl('header.unloadingPlace')}>
              {renderLabel('۲۷. محل تخلیه', 'f_unloadingPlace', 'unloadingPlace')}
              <input
                id="f_unloadingPlace"
                type="text"
                value={d.unloadingPlace}
                onFocus={focusHeader('unloadingPlace', '۲۷. محل تخلیه')}
                onChange={(e) => handleHeaderText('unloadingPlace', '۲۷. محل تخلیه', e.target.value)}
                className={INPUT_CLS}
              />
            </div>

            <div className={`sm:col-span-2 ${hl('header.paymentMethod')}`}>
              {renderLabel('نوع پرداخت', 'f_paymentMethod', 'paymentMethod')}
              <SearchableSelect
                id="f_paymentMethod"
                value={d.paymentMethod}
                options={ORIG_CATALOG.paymentMethods}
                onFocus={focusHeader('paymentMethod', 'نوع پرداخت')}
                onChange={(v) => onHeaderChange('paymentMethod', v)}
              />
            </div>
            <div className="sm:col-span-2">
              {renderLabel('۲۸. اطلاعات مالی و بانکی (غیرفعال)', undefined, undefined, true)}
              <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
            </div>

            <div className={`sm:col-span-2 ${hl('header.exitCustoms')}`}>
              {renderLabel('۲۹. گمرک خروجی', 'f_exitCustoms', 'exitCustoms')}
              <SearchableSelect
                id="f_exitCustoms"
                value={d.exitCustoms}
                options={ORIG_CATALOG.exitCustoms}
                onFocus={focusHeader('exitCustoms', '۲۹. گمرک خروجی')}
                onChange={(v) => onHeaderChange('exitCustoms', v)}
              />
            </div>
            <div className={`sm:col-span-2 ${hl('header.assessmentLocation')}`}>
              {renderLabel('۳۰. محل ارزیابی کالا', 'f_assessmentLocation', 'assessmentLocation')}
              <SearchableSelect
                id="f_assessmentLocation"
                value={d.assessmentLocation}
                options={ORIG_CATALOG.assessmentLocations}
                dir="ltr"
                onFocus={focusHeader('assessmentLocation', '۳۰. محل ارزیابی کالا')}
                onChange={(v) => onHeaderChange('assessmentLocation', v)}
              />
            </div>
          </div>
        </div>

        {/* Row 5: Goods Item (31 to 44) */}
        <div>
          <div className="px-3.5 py-2.5 bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-[#0F3A60] dark:text-blue-300">
              {editingIndex >= 0
                ? `ویرایش ردیف کالا #${it.rowNumber || editingIndex + 1}`
                : `۳۱ تا ۴۴ — مشخصات قلم کالا (ردیف #${d.items.length + 1})`}
            </h3>
            <div className="flex items-center gap-2">
              {editingIndex >= 0 && (
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="h-7 px-2.5 text-xs rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  انصراف
                </button>
              )}
              <button
                type="button"
                onClick={onCommitItem}
                className="inline-flex items-center gap-1 h-7 px-3 text-xs font-medium rounded bg-[#1D70B8] hover:bg-[#165A96] text-white transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingIndex >= 0 ? 'به‌روزرسانی ردیف' : 'ثبت کالا در جدول'}</span>
              </button>
            </div>
          </div>

          <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className={`lg:col-span-2 ${hl('item.packageCount')}`}>
              {renderLabel('تعداد بسته', 'i_packageCount', 'packageCount')}
              <input
                id="i_packageCount"
                type="text"
                dir="ltr"
                value={it.packageCount}
                onFocus={focusItem('packageCount', 'تعداد بسته')}
                onChange={(e) => handleItemText('packageCount', 'تعداد بسته', e.target.value)}
                className={`${INPUT_CLS} font-mono text-left`}
              />
            </div>
            <div className={`lg:col-span-3 ${hl('item.packageType')}`}>
              {renderLabel('نوع بسته', 'i_packageType', 'packageType')}
              <SearchableSelect
                id="i_packageType"
                value={it.packageType}
                options={ORIG_CATALOG.packageTypes}
                onFocus={focusItem('packageType', 'نوع بسته')}
                onChange={(v) => onItemChange('packageType', v)}
              />
            </div>
            <div className={`lg:col-span-3 ${hl('item.brandName')}`}>
              {renderLabel('نام برند', 'i_brandName', 'brandName')}
              <input
                id="i_brandName"
                type="text"
                value={it.brandName}
                onFocus={focusItem('brandName', 'نام برند')}
                onChange={(e) => handleItemText('brandName', 'نام برند', e.target.value)}
                className={INPUT_CLS}
              />
            </div>
            <div className={`lg:col-span-4 ${hl('item.brandType')}`}>
              {renderLabel('نوع ثبت برند', 'i_brandType', 'brandType')}
              <SearchableSelect
                id="i_brandType"
                value={it.brandType}
                options={ORIG_CATALOG.brandTypes}
                onFocus={focusItem('brandType', 'نوع ثبت برند')}
                onChange={(v) => onItemChange('brandType', v)}
              />
            </div>

            <div className={`lg:col-span-6 ${hl('item.goodsDescription')}`}>
              {renderLabel('شرح کالا', 'i_goodsDescription', 'goodsDescription')}
              <textarea
                id="i_goodsDescription"
                value={it.goodsDescription}
                onFocus={focusItem('goodsDescription', 'شرح کالا')}
                onChange={(e) => handleItemText('goodsDescription', 'شرح کالا', e.target.value)}
                className={TEXTAREA_CLS}
              />
            </div>
            <div className={`lg:col-span-3 ${hl('item.goodsModel')}`}>
              {renderLabel('مدل کالا', 'i_goodsModel', 'goodsModel')}
              <input
                id="i_goodsModel"
                type="text"
                dir="ltr"
                value={it.goodsModel}
                onFocus={focusItem('goodsModel', 'مدل کالا')}
                onChange={(e) => handleItemText('goodsModel', 'مدل کالا', e.target.value)}
                className={`${INPUT_CLS} font-mono text-left`}
              />
            </div>
            <div className={`lg:col-span-3 relative ${hsOpen ? 'z-50' : ''} ${hl('item.commodityCode')}`}>
              {renderLabel('۳۳. کد کالا (تعرفه / HS)', 'i_commodityCode', 'commodityCode')}
              <div className="relative">
                <input
                  id="i_commodityCode"
                  type="text"
                  dir="ltr"
                  value={it.commodityCode}
                  onFocus={() => {
                    focusItem('commodityCode', '۳۳. کد کالا (تعرفه / HS)')();
                    setHsOpen(true);
                  }}
                  onBlur={() => setTimeout(() => setHsOpen(false), 160)}
                  onChange={(e) => {
                    onItemChange('commodityCode', e.target.value);
                    setHsOpen(true);
                  }}
                  placeholder="مثلاً 09102010"
                  className={`${INPUT_CLS} font-mono text-left pl-7`}
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              {hsChapter && (
                <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 truncate">فصل: {hsChapter}</div>
              )}
              {hsOpen && hsMatches.length > 0 && (
                <div className="absolute z-[60] mt-1 w-72 right-0 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {hsMatches.map((h) => (
                    <button
                      key={h.code}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onItemChange('commodityCode', h.code);
                        if (!it.goodsDescription.trim()) onItemChange('goodsDescription', h.fa);
                        setHsOpen(false);
                      }}
                      className="w-full px-2.5 py-1.5 text-right hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <div className="font-mono text-[11px] font-semibold text-[#0F3A60] dark:text-blue-300" dir="ltr">
                        {h.code}
                      </div>
                      <div className="text-[11px] text-slate-700 dark:text-slate-200 truncate">{h.fa}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={`lg:col-span-3 ${hl('item.originCountry')}`}>
              {renderLabel('۳۴. کشور سازنده', 'i_originCountry', 'originCountry')}
              <SearchableSelect
                id="i_originCountry"
                value={it.originCountry}
                options={ORIG_CATALOG.countries}
                onFocus={focusItem('originCountry', '۳۴. کشور سازنده')}
                onChange={(v) => onItemChange('originCountry', v)}
              />
            </div>
            <div className={`lg:col-span-3 ${hl('item.koderCondition')}`}>
              {renderLabel('۴۳. کدر', 'i_koderCondition', 'koderCondition')}
              <SearchableSelect
                id="i_koderCondition"
                value={it.koderCondition}
                options={ORIG_CATALOG.koderConditions}
                onFocus={focusItem('koderCondition', '۴۳. کدر')}
                onChange={(v) => onItemChange('koderCondition', v)}
              />
            </div>
            <div className={`lg:col-span-2 ${hl('item.grossWeight')}`}>
              {renderLabel('۳۵. وزن ناخالص (kg)', 'i_grossWeight', 'grossWeight')}
              <input
                id="i_grossWeight"
                type="text"
                dir="ltr"
                value={it.grossWeight}
                onFocus={focusItem('grossWeight', '۳۵. وزن ناخالص (kg)')}
                onChange={(e) => handleItemText('grossWeight', '۳۵. وزن ناخالص (kg)', e.target.value)}
                className={`${INPUT_CLS} font-mono text-left`}
              />
            </div>
            <div className={`lg:col-span-2 ${hl('item.netWeight')}`}>
              {renderLabel('۳۸. وزن خالص (kg)', 'i_netWeight', 'netWeight')}
              <input
                id="i_netWeight"
                type="text"
                dir="ltr"
                value={it.netWeight}
                onFocus={focusItem('netWeight', '۳۸. وزن خالص (kg)')}
                onChange={(e) => handleItemText('netWeight', '۳۸. وزن خالص (kg)', e.target.value)}
                className={`${INPUT_CLS} font-mono text-left`}
              />
            </div>
            <div className={`lg:col-span-2 ${hl('item.unitQuantity')}`}>
              {renderLabel('۴۱. تعداد واحد', 'i_unitQuantity', 'unitQuantity')}
              <input
                id="i_unitQuantity"
                type="text"
                dir="ltr"
                value={it.unitQuantity}
                onFocus={focusItem('unitQuantity', '۴۱. تعداد واحد')}
                onChange={(e) => handleItemText('unitQuantity', '۴۱. تعداد واحد', e.target.value)}
                className={`${INPUT_CLS} font-mono text-left`}
              />
            </div>

            <div className={`lg:col-span-3 ${hl('item.unit')}`}>
              {renderLabel('واحد', 'i_unit', 'unit')}
              <SearchableSelect
                id="i_unit"
                value={it.unit}
                options={ORIG_CATALOG.unitTypes}
                onFocus={focusItem('unit', 'واحد')}
                onChange={(v) => onItemChange('unit', v)}
              />
            </div>
            <div className={`lg:col-span-3 ${hl('item.itemValue')}`}>
              {renderLabel('۴۲. ارزش قلم کالا (دلاری / ارزی)', 'i_itemValue', 'itemValue')}
              <input
                id="i_itemValue"
                type="text"
                dir="ltr"
                value={it.itemValue}
                onFocus={focusItem('itemValue', '۴۲. ارزش قلم کالا')}
                onChange={(e) => handleItemText('itemValue', '۴۲. ارزش قلم کالا', e.target.value)}
                className={`${INPUT_CLS} font-mono text-left`}
              />
            </div>
            <div className={`lg:col-span-6 ${hl('item.commercialDescription')}`}>
              {renderLabel('شرح تجاری کالا', 'i_commercialDescription', 'commercialDescription')}
              <textarea
                id="i_commercialDescription"
                value={it.commercialDescription}
                onFocus={focusItem('commercialDescription', 'شرح تجاری کالا')}
                onChange={(e) => handleItemText('commercialDescription', 'شرح تجاری کالا', e.target.value)}
                className={TEXTAREA_CLS}
              />
            </div>
            <div className={`lg:col-span-6 ${hl('item.billOfLadingDescription')}`}>
              {renderLabel('شرح کالا در بارنامه', 'i_billOfLadingDescription', 'billOfLadingDescription')}
              <textarea
                id="i_billOfLadingDescription"
                dir="ltr"
                value={it.billOfLadingDescription}
                onFocus={focusItem('billOfLadingDescription', 'شرح کالا در بارنامه')}
                onChange={(e) => handleItemText('billOfLadingDescription', 'شرح کالا در بارنامه', e.target.value)}
                className={`${TEXTAREA_CLS} font-mono text-left`}
              />
            </div>

            {/* Dashed Disabled Strip — Exact match to original screenshots */}
            <div className="lg:col-span-12 pt-2 border-t border-dashed border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-3">
                {renderLabel('شماره مجوز استاندارد', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
              <div className="lg:col-span-3">
                {renderLabel('تاریخ ثبت مجوز (سال / ماه / روز)', undefined, undefined, true)}
                <div className="grid grid-cols-3 gap-1.5">
                  <input disabled value="" placeholder="سال" className={`${DISABLED_CLS} text-center`} />
                  <input disabled value="" placeholder="ماه" className={`${DISABLED_CLS} text-center`} />
                  <input disabled value="" placeholder="روز" className={`${DISABLED_CLS} text-center`} />
                </div>
              </div>
              <div className="lg:col-span-6">
                {renderLabel('علامت و بسته‌ها', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
              <div className="lg:col-span-3">
                {renderLabel('شماره قبض انبار', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
              <div className="lg:col-span-3">
                {renderLabel('قبض انبار الکترونیک', undefined, undefined, true)}
                <input disabled value="" placeholder="غیرفعال" className={DISABLED_CLS} />
              </div>
              <div className="lg:col-span-2">
                {renderLabel('بیمه / کرایه', undefined, undefined, true)}
                <div className="grid grid-cols-2 gap-1.5">
                  <input disabled value="" placeholder="بیمه" className={DISABLED_CLS} />
                  <input disabled value="" placeholder="کرایه" className={DISABLED_CLS} />
                </div>
              </div>
              <div className="lg:col-span-4">
                {renderLabel('۴۴. فاکتور / بارنامه / مانیفست', undefined, undefined, true)}
                <div className="grid grid-cols-3 gap-1.5">
                  <input disabled value="" placeholder="فاکتور" className={DISABLED_CLS} />
                  <input disabled value="" placeholder="بارنامه" className={DISABLED_CLS} />
                  <input disabled value="" placeholder="مانیفست" className={DISABLED_CLS} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Registered Goods Table */}
        <div className="overflow-x-auto rounded-b-lg">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-3 py-2 font-semibold">ردیف</th>
                <th className="px-3 py-2 font-semibold">شرح کالا</th>
                <th className="px-3 py-2 font-semibold">کد تعرفه</th>
                <th className="px-3 py-2 font-semibold">بسته‌ها</th>
                <th className="px-3 py-2 font-semibold">تعداد واحد</th>
                <th className="px-3 py-2 font-semibold">ناخالص</th>
                <th className="px-3 py-2 font-semibold">خالص</th>
                <th className="px-3 py-2 font-semibold">ارزش قلمی</th>
                <th className="px-3 py-2 font-semibold text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {d.items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-5 text-center text-slate-400 dark:text-slate-500">
                    هنوز ردیف کالایی ثبت نشده است. اطلاعات بخش کالا را وارد کنید یا مستقیم دکمه «ثبت کالا در جدول» را بزنید.
                  </td>
                </tr>
              ) : (
                d.items.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-3 py-2 tabular-nums">{row.rowNumber || idx + 1}</td>
                    <td className="px-3 py-2 max-w-[200px] truncate">{row.goodsDescription || '—'}</td>
                    <td className="px-3 py-2 font-mono" dir="ltr">{row.commodityCode || '—'}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {row.packageCount || '0'} {row.packageType || ''}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{row.unitQuantity || '—'}</td>
                    <td className="px-3 py-2 tabular-nums">{formatNum(row.grossWeight)}</td>
                    <td className="px-3 py-2 tabular-nums">{formatNum(row.netWeight)}</td>
                    <td className="px-3 py-2 tabular-nums">{formatNum(row.itemValue)}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditItem(idx)}
                          className="p-1 rounded text-[#1D70B8] hover:bg-blue-50 dark:hover:bg-slate-800"
                          title="ویرایش"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(idx)}
                          className="p-1 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
