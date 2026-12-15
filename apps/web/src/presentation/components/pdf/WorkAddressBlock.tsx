/** @jsxImportSource . */
import { StyleSheet, Text, View } from "@react-pdf/renderer";
import { DocumentAddressSchema } from "@/api/schemas/commercial-document-schema";

const styles = StyleSheet.create({
  block: {
    flexDirection: "row",
    marginBottom: 14
  },
  label: {
    fontSize: 10,
    fontWeight: "bold",
    marginRight: 6
  },
  address: {
    flex: 1,
    fontSize: 10
  }
});

// Addresses wrap between words only: splitting a street or town name with a hyphen reads badly.
const keepWordsWhole = (word: string): string[] => [word];

interface WorkAddressBlockProps {
  address: DocumentAddressSchema | null | undefined;
  label: string;
}

/**
 * Where the invoiced work was done (the client's work address), shown above the job items table on
 * the first page of invoices only. It is rendered whenever it has content, even when it matches the
 * billing address; it is only omitted when empty (incomplete drafts in the live preview).
 */
export function WorkAddressBlock({ address, label }: WorkAddressBlockProps) {
  const street = address?.street?.trim() ?? "";
  const postalCode = address?.postalCode?.trim() ?? "";
  const city = address?.city?.trim() ?? "";
  if (!street && !postalCode && !city) return null;

  const locality = [postalCode, city].filter(Boolean).join(" ");
  const line = [street, locality].filter(Boolean).join(", ");

  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}:</Text>
      <Text style={styles.address} hyphenationCallback={keepWordsWhole}>
        {line}
      </Text>
    </View>
  );
}
