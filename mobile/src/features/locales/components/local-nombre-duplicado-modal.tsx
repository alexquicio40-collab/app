import type { LocalDuplicado } from "@/features/locales/lib/nombre";
import { theme } from "@/lib/theme";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

type LocalNombreDuplicadoModalProps = {
  open: boolean;
  nombre: string;
  items: LocalDuplicado[];
  onClose: () => void;
};

export function LocalNombreDuplicadoModal({
  open,
  nombre,
  items,
  onClose,
}: LocalNombreDuplicadoModalProps) {
  if (!open) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card}>
          <View style={styles.accent} />
          <View style={styles.iconWrap}>
            <Text style={styles.icon}>!</Text>
          </View>
          <Text style={styles.kicker}>Nombre ocupado</Text>
          <Text style={styles.title}>Este local ya existe</Text>
          <Text style={styles.lead}>
            No se puede registrar “{nombre.trim() || "este nombre"}” porque ya hay un proveedor con el mismo nombre.
          </Text>

          <View style={styles.list}>
            {items.map((item) => (
              <View key={item.id || item.nombre} style={styles.row}>
                <Text style={styles.rowName} numberOfLines={2}>
                  {item.nombre}
                </Text>
                {item.direccion ? (
                  <Text style={styles.rowMeta} numberOfLines={2}>
                    {item.direccion}
                  </Text>
                ) : null}
                {item.ruc ? <Text style={styles.rowRuc}>RUC {item.ruc}</Text> : null}
              </View>
            ))}
          </View>

          <Pressable onPress={onClose} style={styles.ok}>
            <Text style={styles.okText}>Entendido</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(8, 61, 48, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 22,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 16,
    alignItems: "center",
    gap: 6,
    overflow: "hidden",
    shadowColor: "#083D30",
    shadowOpacity: 0.28,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
    elevation: 16,
  },
  accent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: theme.colors.gold,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(185, 28, 28, 0.12)",
    borderWidth: 1.5,
    borderColor: "rgba(185, 28, 28, 0.28)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  icon: {
    color: theme.colors.danger,
    fontSize: 26,
    fontWeight: "900",
    lineHeight: 30,
  },
  kicker: {
    color: theme.colors.gold,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  title: {
    color: theme.colors.ink,
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  lead: {
    color: theme.colors.muted,
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 6,
  },
  list: {
    width: "100%",
    gap: 8,
    marginBottom: 8,
  },
  row: {
    width: "100%",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: theme.colors.cream,
    borderWidth: 1.5,
    borderColor: theme.colors.line,
    gap: 2,
  },
  rowName: { color: theme.colors.ink, fontSize: 14, fontWeight: "800" },
  rowMeta: { color: theme.colors.muted, fontSize: 12, fontWeight: "600" },
  rowRuc: { color: theme.colors.gold, fontSize: 11, fontWeight: "800" },
  ok: {
    width: "100%",
    height: 46,
    borderRadius: 12,
    backgroundColor: theme.colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  okText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});
