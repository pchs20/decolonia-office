/** @jsxImportSource . */
import { StyleSheet, Text, View } from "@react-pdf/renderer";
import { PdfLabels, formatPdfPageLabel } from "@/presentation/i18n/pdf-translations";
import { PAGE_PADDING_HORIZONTAL } from "@/presentation/components/pdf/page-metrics";

const styles = StyleSheet.create({
  footer: {
    position: "absolute",
    bottom: 24,
    left: PAGE_PADDING_HORIZONTAL,
    right: PAGE_PADDING_HORIZONTAL,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#ddd",
    paddingTop: 6
  },
  text: {
    fontSize: 8,
    color: "#888"
  }
});

interface PageFooterProps {
  /** Localized document type, e.g. "Presupuesto" or "FACTURA". */
  documentType: string;
  number: string;
  labels: Pick<PdfLabels, "pageOf">;
}

/** Identifies every page of the document: type and number on the left, "Page X of Y" on the right. */
export function PageFooter({ documentType, number, labels }: PageFooterProps) {
  return (
    <View fixed style={styles.footer}>
      <Text style={styles.text}>
        {documentType} {number}
      </Text>
      <Text
        style={styles.text}
        render={({ pageNumber, totalPages }) => formatPdfPageLabel(labels.pageOf, pageNumber, totalPages)}
      />
    </View>
  );
}
