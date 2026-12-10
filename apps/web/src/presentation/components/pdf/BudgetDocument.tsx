/** @jsxImportSource . */
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { BudgetResponse } from "@/api/schemas/budget-schemas";
import { JobItemResponse } from "@/api/schemas/job-item-schemas";
import { DocumentHeader } from "@/presentation/components/pdf/DocumentHeader";
import { ContinuationTableHeader, JobItemsTable } from "@/presentation/components/pdf/JobItemsTable";
import { ClosingBlock } from "@/presentation/components/pdf/ClosingBlock";
import { PageFooter } from "@/presentation/components/pdf/PageFooter";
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
    backgroundColor: brandColors.budgets.DEFAULT,
    marginTop: -40,
    marginLeft: -48,
    marginRight: -48,
    marginBottom: 34
  },
  disclaimer: {
    marginBottom: 16,
    fontSize: 9,
    color: "#555"
  }
});

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("es-ES");
}

interface BudgetDocumentProps {
  budget: BudgetResponse;
  items: JobItemResponse[];
  labels: PdfLabels;
  imageSource: string;
}

export function BudgetDocument({ budget, items, labels, imageSource }: BudgetDocumentProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <ContinuationTableHeader items={items} labels={labels} />
        <View style={styles.accentBar} />
        <DocumentHeader
          worker={budget.worker}
          client={budget.client}
          title={labels.budget.toUpperCase()}
          number={budget.number}
          date={formatDate(budget.deliveredAt)}
          numberLabel={labels.number}
          dateLabel={labels.date}
          phoneLabel={labels.phone}
          imageSource={imageSource}
        />

        <View style={styles.divider} />

        <JobItemsTable
          items={items}
          labels={labels}
          closing={
            <ClosingBlock>
              <DocumentSummary
                bankAccount={budget.worker.bankAccount}
                subtotalAmount={budget.subtotalAmount}
                taxAmount={budget.taxAmount}
                totalAmount={budget.totalAmount}
                tax={budget.tax}
                labels={labels}
              />

              <Text style={styles.disclaimer}>{labels.disclaimer}</Text>
            </ClosingBlock>
          }
        />

        <PageFooter documentType={labels.budget} number={budget.number} labels={labels} />
      </Page>
    </Document>
  );
}
