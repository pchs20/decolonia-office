/** @jsxImportSource . */
import { Document, Page, StyleSheet, View } from "@react-pdf/renderer";
import { InvoiceResponse } from "@/api/schemas/invoice-schemas";
import { JobItemResponse } from "@/api/schemas/job-item-schemas";
import { DocumentHeader } from "@/presentation/components/pdf/DocumentHeader";
import { ContinuationTableHeader, JobItemsTable } from "@/presentation/components/pdf/JobItemsTable";
import { ClosingBlock } from "@/presentation/components/pdf/ClosingBlock";
import { PageFooter } from "@/presentation/components/pdf/PageFooter";
import { WorkAddressBlock } from "@/presentation/components/pdf/WorkAddressBlock";
import { PAGE_PADDING_BOTTOM } from "@/presentation/components/pdf/page-metrics";
import { DocumentSummary } from "@/presentation/components/pdf/DocumentSummary";
import { PdfLabels } from "@/presentation/i18n/pdf-translations";
import { brandColors } from "@/lib/brand-colors";

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    paddingTop: 40,
    paddingBottom: PAGE_PADDING_BOTTOM,
    paddingHorizontal: 48,
    color: "#222"
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
    marginBottom: 16
  },
  accentBar: {
    height: 6,
    backgroundColor: brandColors.invoices.DEFAULT,
    marginTop: -40,
    marginLeft: -48,
    marginRight: -48,
    marginBottom: 34
  }
});

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("es-ES");
}

interface InvoiceDocumentProps {
  invoice: InvoiceResponse;
  items: JobItemResponse[];
  labels: PdfLabels;
  imageSource: string;
}

export function InvoiceDocument({ invoice, items, labels, imageSource }: InvoiceDocumentProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <ContinuationTableHeader items={items} labels={labels} />
        <View style={styles.accentBar} />
        <DocumentHeader
          worker={invoice.worker}
          client={invoice.client}
          title={labels.invoice}
          number={invoice.number}
          date={formatDate(invoice.issuedAt)}
          numberLabel={labels.number}
          dateLabel={labels.date}
          phoneLabel={labels.phone}
          imageSource={imageSource}
        />

        <View style={styles.divider} />

        <WorkAddressBlock address={invoice.client.workAddress} label={labels.workAddress} />

        <JobItemsTable
          items={items}
          labels={labels}
          closing={
            <ClosingBlock>
              <DocumentSummary
                bankAccount={invoice.worker.bankAccount}
                subtotalAmount={invoice.subtotalAmount}
                taxAmount={invoice.taxAmount}
                totalAmount={invoice.totalAmount}
                tax={invoice.tax}
                labels={labels}
              />
            </ClosingBlock>
          }
        />

        <PageFooter documentType={labels.invoice} number={invoice.number} labels={labels} />
      </Page>
    </Document>
  );
}
