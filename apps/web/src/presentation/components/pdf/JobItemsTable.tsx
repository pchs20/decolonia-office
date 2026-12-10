/** @jsxImportSource . */
import { StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { JobItemResponse } from "@/api/schemas/job-item-schemas";
import { PdfLabels } from "@/presentation/i18n/pdf-translations";
import { shouldKeepRowTogether } from "@/presentation/components/pdf/page-metrics";

const styles = StyleSheet.create({
  table: {
    marginBottom: 0
  },
  headerRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#333",
    paddingBottom: 4,
    marginBottom: 4
  },
  row: {
    flexDirection: "row",
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0"
  },
  colQty: {
    width: "10%",
    fontSize: 9,
    textAlign: "right"
  },
  colUnitPrice: {
    width: "20%",
    fontSize: 9,
    textAlign: "right"
  },
  colTotal: {
    width: "20%",
    fontSize: 9,
    textAlign: "right"
  },
  headerText: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#333"
  }
});

function formatCurrency(value: number | null | undefined): string {
  if (value == null) return "";
  return `${value.toFixed(2)} €`;
}

function formatQuantity(value: number | null | undefined): string {
  if (value == null) return "";
  return value % 1 === 0 ? value.toString() : value.toFixed(2);
}

type TableLabels = Pick<PdfLabels, "description" | "quantity" | "unitPrice" | "totalPrice">;

interface TableColumns {
  showQuantity: boolean;
  showUnitPrice: boolean;
  showTotal: boolean;
  /** Share of the table width (0-1) left for the description column. */
  descriptionShare: number;
}

/** Which optional columns the table shows. Shared by the first and the repeated header. */
export function getTableColumns(items: JobItemResponse[]): TableColumns {
  const showQuantity = items.some(i => i.quantity != null);
  const showUnitPrice = items.some(i => i.unitPrice != null);
  const showTotal = items.some(i => i.totalPrice != null || i.unitPrice != null);
  // Remaining width after optional numeric columns goes to description
  const numericWidth = (showQuantity ? 10 : 0) + (showUnitPrice ? 20 : 0) + (showTotal ? 20 : 0);
  return { showQuantity, showUnitPrice, showTotal, descriptionShare: (100 - numericWidth) / 100 };
}

interface ItemsTableHeaderProps {
  columns: TableColumns;
  labels: TableLabels;
}

export function ItemsTableHeader({ columns, labels }: ItemsTableHeaderProps) {
  const { showQuantity, showUnitPrice, showTotal, descriptionShare } = columns;
  return (
    <View style={styles.headerRow}>
      <Text style={[styles.headerText, { width: `${Math.round(descriptionShare * 100)}%`, fontSize: 9 }]}>
        {labels.description}
      </Text>
      {showQuantity ? <Text style={[styles.colQty, styles.headerText]}>{labels.quantity}</Text> : null}
      {showUnitPrice ? <Text style={[styles.colUnitPrice, styles.headerText]}>{labels.unitPrice}</Text> : null}
      {showTotal ? <Text style={[styles.colTotal, styles.headerText]}>{labels.totalPrice}</Text> : null}
    </View>
  );
}

interface ContinuationTableHeaderProps {
  items: JobItemResponse[];
  labels: TableLabels;
}

/**
 * Repeats the table header at the top of every page after the first. It must be the first child of
 * the page: react-pdf renders `fixed` elements on every page, and this one renders nothing on page 1,
 * where the regular header is part of the table.
 */
export function ContinuationTableHeader({ items, labels }: ContinuationTableHeaderProps) {
  const columns = getTableColumns(items);
  return (
    <View
      fixed
      render={({ pageNumber }) => (pageNumber > 1 ? <ItemsTableHeader columns={columns} labels={labels} /> : null)}
    />
  );
}

interface JobItemsTableProps {
  items: JobItemResponse[];
  labels: TableLabels;
  /**
   * Content that follows the last row (the closing block). It is kept on the same page as the last
   * row, so the totals never end up on a page without any item above them.
   */
  closing?: ReactNode;
}

export function JobItemsTable({ items, labels, closing }: JobItemsTableProps) {
  const columns = getTableColumns(items);
  const { showQuantity, showUnitPrice, showTotal, descriptionShare } = columns;
  const descWidth = `${Math.round(descriptionShare * 100)}%`;

  const renderRow = (item: JobItemResponse) => (
    // Rows that fit on a page move whole to the next page; only a row taller than that may split.
    <View key={item.id} style={styles.row} wrap={!shouldKeepRowTogether(item, descriptionShare)}>
      <View style={{ width: descWidth }}>
        <Text style={{ fontSize: 9, fontWeight: "bold" }}>{item.title}</Text>
        {item.description ? (
          <Text style={{ fontSize: 8, color: "#666" }} orphans={2} widows={2}>
            {item.description}
          </Text>
        ) : null}
      </View>
      {showQuantity ? <Text style={styles.colQty}>{formatQuantity(item.quantity)}</Text> : null}
      {showUnitPrice ? <Text style={styles.colUnitPrice}>{formatCurrency(item.unitPrice)}</Text> : null}
      {showTotal ? <Text style={styles.colTotal}>{formatCurrency(item.totalPrice ?? item.unitPrice)}</Text> : null}
    </View>
  );

  const lastItem = items[items.length - 1];
  const leadingItems = lastItem ? items.slice(0, -1) : items;
  // A breakable (oversized) last row cannot be bundled without risking truncation.
  const bundleLastRowWithClosing = lastItem !== undefined && shouldKeepRowTogether(lastItem, descriptionShare);

  return (
    <View style={styles.table}>
      <ItemsTableHeader columns={columns} labels={labels} />
      {leadingItems.map(renderRow)}
      {bundleLastRowWithClosing ? (
        <View wrap={false}>
          {renderRow(lastItem)}
          {closing}
        </View>
      ) : (
        <>
          {lastItem ? renderRow(lastItem) : null}
          {closing}
        </>
      )}
    </View>
  );
}
