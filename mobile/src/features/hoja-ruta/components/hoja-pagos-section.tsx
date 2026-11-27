import type { HojaPagoFoto } from "@/features/hoja-ruta/types";
import { theme } from "@/lib/theme";
import { Image, StyleSheet, Text, View } from "react-native";

type HojaPagosSectionProps = {
  pagos: HojaPagoFoto[];
};

export function HojaPagosSection({ pagos }: HojaPagosSectionProps) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Pagos realizados</Text>
      <Text style={styles.hint}>
        Fotos de pago de todos los recojos del día. Quedan en esta hoja al exportar.
      </Text>
      {pagos.length === 0 ? (
        <Text style={styles.empty}>Aún no hay fotos de pago en los recojos de este día.</Text>
      ) : (
        <View style={styles.grid}>
          {pagos.map((pago) => (
            <View key={pago.id} style={styles.card}>
              <Image source={{ uri: pago.uri }} style={styles.img} />
              <Text style={styles.caption} numberOfLines={1}>
                {pago.localNombre}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: 10,
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.line,
    gap: 8,
  },
  title: { color: theme.colors.ink, fontSize: 14, fontWeight: "900" },
  hint: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
  },
  empty: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: "600",
    paddingVertical: 8,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: {
    width: "31%",
    minWidth: 96,
    flexGrow: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: theme.colors.cream,
    borderWidth: 1,
    borderColor: theme.colors.line,
  },
  img: { width: "100%", height: 88, backgroundColor: theme.colors.cream },
  caption: {
    color: theme.colors.muted,
    fontSize: 10,
    fontWeight: "700",
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
});
