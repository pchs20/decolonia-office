"use client";

import { ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

interface DocumentEditorLayoutProps {
  form: ReactNode;
  preview: ReactNode;
  pageCount: number | null;
}

/**
 * Wide screens show the form and a sticky preview side by side. Narrower screens show tabs. Both panes
 * stay mounted so form state is never lost when switching.
 */
export function DocumentEditorLayout({ form, preview, pageCount }: DocumentEditorLayoutProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<"edit" | "preview">("edit");

  const tabClass = (active: boolean) =>
    `flex-1 px-4 py-2 text-sm font-medium border-b-2 ${active ? "border-gray-900 text-gray-900" : "border-transparent text-gray-500"}`;

  // The app shell caps <main> at 880px; on wide screens the wrapper breaks out of it so the preview fits beside the form.
  return (
    <div className="xl:relative xl:left-1/2 xl:w-[min(calc(100vw-4rem),96rem)] xl:-translate-x-1/2 xl:grid xl:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] xl:gap-6 xl:items-start">
      <div className="mb-3 flex border-b bg-white xl:hidden" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "edit"} className={tabClass(tab === "edit")} onClick={() => setTab("edit")}>
          {t("documentPreview.tabEdit")}
        </button>
        <button type="button" role="tab" aria-selected={tab === "preview"} className={tabClass(tab === "preview")} onClick={() => setTab("preview")}>
          {pageCount ? t("documentPreview.tabPreviewWithPages", { count: pageCount }) : t("documentPreview.tabPreview")}
        </button>
      </div>

      <div className={`${tab === "edit" ? "block" : "hidden"} xl:block`}>{form}</div>
      <div className={`${tab === "preview" ? "block" : "hidden"} h-[calc(100vh-9rem)] xl:sticky xl:top-4 xl:block xl:h-[calc(100vh-2rem)]`}>
        {preview}
      </div>
    </div>
  );
}
