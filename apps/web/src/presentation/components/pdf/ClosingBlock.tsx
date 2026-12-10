/** @jsxImportSource . */
import { StyleSheet, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";

const styles = StyleSheet.create({
  block: {
    marginTop: 16
  }
});

interface ClosingBlockProps {
  children: ReactNode;
}

/**
 * Keeps the closing content (payment details, totals and, for budgets, the disclaimer) in one piece:
 * if it does not fit below the last item, the whole block moves to the next page instead of being
 * split or leaving a fragment alone on a page. Its height is small and bounded, so it is always safe
 * to mark it unbreakable.
 */
export function ClosingBlock({ children }: ClosingBlockProps) {
  return <View wrap={false} style={styles.block}>
      {children}
    </View>;
}
