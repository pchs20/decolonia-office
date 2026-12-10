"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export interface JobItemFormData {
  title: string;
  description?: string;
  quantity?: number | null;
  unitPrice?: number | null;
  totalPrice?: number | null;
}

interface JobItemFormProps {
  onSubmit: (item: JobItemFormData) => Promise<void>;
  onCancel: () => void;
  initialData?: JobItemFormData;
  submitLabel?: string;
  brandColor?: "budgets" | "invoices";
  embedded?: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  /** Reports the values being typed (null once the form closes) so a preview can show the item before it is added. */
  onValuesChange?: (values: JobItemFormData | null) => void;
}

const submitButtonClasses = {
  budgets: "bg-budgets hover:bg-budgets/90",
  invoices: "bg-invoices hover:bg-invoices/90"
} as const;

const MIN_DESCRIPTION_LINES = 3;
const MAX_DESCRIPTION_LINES = 15;

function normalizeFormData(data?: JobItemFormData): Required<JobItemFormData> {
  return {
    title: data?.title || "",
    description: data?.description || "",
    quantity: data?.quantity ?? null,
    unitPrice: data?.unitPrice ?? null,
    totalPrice: data?.totalPrice ?? null
  };
}

export function JobItemForm({
  onSubmit,
  onCancel,
  initialData,
  submitLabel,
  brandColor = "budgets",
  embedded = false,
  onDirtyChange,
  onValuesChange
}: JobItemFormProps) {
  const { t } = useTranslation();
  const initialTitle = initialData?.title || "";
  const initialDescription = initialData?.description || "";
  const initialQuantity = initialData?.quantity ?? null;
  const initialUnitPrice = initialData?.unitPrice ?? null;
  const initialTotalPrice = initialData?.totalPrice ?? null;

  const [formData, setFormData] = useState<JobItemFormData>(() =>
    normalizeFormData({
      title: initialTitle,
      description: initialDescription,
      quantity: initialQuantity,
      unitPrice: initialUnitPrice,
      totalPrice: initialTotalPrice
    })
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const resizeTextarea = (textarea: HTMLTextAreaElement | null) => {
    if (!textarea) {
      return;
    }

    const computedStyle = window.getComputedStyle(textarea);
    const lineHeight = Number.parseFloat(computedStyle.lineHeight);
    const resolvedLineHeight = Number.isFinite(lineHeight) && lineHeight > 0 ? lineHeight : 20;
    const minHeight = resolvedLineHeight * MIN_DESCRIPTION_LINES;
    const maxHeight = resolvedLineHeight * MAX_DESCRIPTION_LINES;

    textarea.style.height = `${minHeight}px`;
    const nextHeight = Math.max(minHeight, Math.min(textarea.scrollHeight, maxHeight));
    textarea.style.height = `${nextHeight}px`;
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? "auto" : "hidden";
  };

  const initialFormData = useMemo(
    () =>
      normalizeFormData({
        title: initialTitle,
        description: initialDescription,
        quantity: initialQuantity,
        unitPrice: initialUnitPrice,
        totalPrice: initialTotalPrice
      }),
    [initialTitle, initialDescription, initialQuantity, initialUnitPrice, initialTotalPrice]
  );
  const normalizedFormData = normalizeFormData(formData);

  useEffect(() => {
    resizeTextarea(titleRef.current);
    resizeTextarea(descriptionRef.current);
  }, [formData.title, formData.description]);

  useEffect(() => {
    setFormData(initialFormData);
  }, [initialFormData]);

  useEffect(() => {
    const isDirty = JSON.stringify(normalizedFormData) !== JSON.stringify(initialFormData);
    onDirtyChange?.(isDirty);
  }, [initialFormData, normalizedFormData, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  const onValuesChangeRef = useRef(onValuesChange);
  onValuesChangeRef.current = onValuesChange;
  const valuesSignature = JSON.stringify(normalizedFormData);

  useEffect(() => {
    onValuesChangeRef.current?.(JSON.parse(valuesSignature));
  }, [valuesSignature]);

  useEffect(() => {
    return () => {
      onValuesChangeRef.current?.(null);
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const parseNullableNumber = (raw: string): number | null => {
      if (raw.trim() === "") {
        return null;
      }
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : null;
    };
    setFormData(prev => ({
      ...prev,
      [name]: name === "quantity" || name === "unitPrice" || name === "totalPrice"
        ? parseNullableNumber(value)
        : value
    }));
  };

  const submitItem = async () => {
    setError(null);

    if (!formData.title?.trim()) {
      setError(t("commercialDocuments.title"));
      return;
    }

    setLoading(true);
    try {
      await onSubmit(formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.errors.unknown"));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitItem();
  };

  const handleEmbeddedKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && !(e.target instanceof HTMLTextAreaElement)) {
      e.preventDefault();
      void submitItem();
    }
  };

  const effectiveTotal = formData.totalPrice ?? (
    formData.quantity !== null && formData.quantity !== undefined
    && formData.unitPrice !== null && formData.unitPrice !== undefined
      ? formData.quantity * formData.unitPrice
      : 0
  );

  const formContent = (
    <>
      {error && (
        <div className="p-2 bg-red-100 text-red-700 text-sm rounded">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium mb-1">{t("commercialDocuments.title")}</label>
        <textarea
          ref={titleRef}
          name="title"
          value={formData.title}
          onChange={handleChange}
          required
          className="w-full px-3 py-2 border rounded text-sm"
          rows={MIN_DESCRIPTION_LINES}
          style={{ minHeight: "4.5rem", overflowY: "hidden" }}
          placeholder={t("commercialDocuments.title")}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">{t("commercialDocuments.description")}</label>
        <textarea
          ref={descriptionRef}
          name="description"
          value={formData.description}
          onChange={handleChange}
          className="w-full px-3 py-2 border rounded text-sm"
          rows={MIN_DESCRIPTION_LINES}
          style={{ minHeight: "4.5rem", overflowY: "hidden" }}
          placeholder={t("common.name")}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-sm font-medium mb-1">{t("commercialDocuments.quantity")}</label>
          <input
            type="number"
            name="quantity"
            value={formData.quantity ?? ""}
            onChange={handleChange}
            step="0.01"
            className="w-full px-3 py-2 border rounded text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">{t("commercialDocuments.unitPrice")}</label>
          <input
            type="number"
            name="unitPrice"
            value={formData.unitPrice ?? ""}
            onChange={handleChange}
            step="0.01"
            className="w-full px-3 py-2 border rounded text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">{t("commercialDocuments.totalPrice")}</label>
          <input
            type="number"
            name="totalPrice"
            value={formData.totalPrice ?? ""}
            onChange={handleChange}
            step="0.01"
            className="w-full px-3 py-2 border rounded text-sm"
          />
          <div className="mt-1 text-xs text-gray-500">
            {t("commercialDocuments.fields.calculatedTotal")}: ${effectiveTotal.toFixed(2)}
          </div>
        </div>
      </div>

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-2 border rounded text-sm hover:bg-gray-100"
        >
          {t("common.cancel")}
        </button>
        <button
          type={embedded ? "button" : "submit"}
          onClick={embedded ? () => void submitItem() : undefined}
          disabled={loading}
          className={`px-3 py-2 ${submitButtonClasses[brandColor]} text-white text-sm rounded disabled:bg-gray-400`}
        >
          {loading ? t("common.saving") : (submitLabel || t("common.add"))}
        </button>
      </div>
    </>
  );

  if (embedded) {
    return (
      <div onKeyDown={handleEmbeddedKeyDown} className="space-y-3 p-4 bg-gray-50 rounded-lg border">
        {formContent}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 p-4 bg-gray-50 rounded-lg border">
      {formContent}
    </form>
  );
}
