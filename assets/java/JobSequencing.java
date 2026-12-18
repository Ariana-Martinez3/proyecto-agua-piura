import java.util.*;

public class JobSequencing {
    record Orden(String id, int plazo, int puntos) {}
    record Asignacion(Orden orden, int intervalo) {}

    static List<Asignacion> programar(List<Orden> ordenes) {
        int maxPlazo = ordenes.stream().mapToInt(Orden::plazo).max().orElse(0);
        Orden[] slots = new Orden[maxPlazo];
        ordenes.sort(Comparator.comparingInt(Orden::puntos).reversed());
        List<Asignacion> salida = new ArrayList<>();
        for (Orden o : ordenes) {
            for (int t = Math.min(o.plazo(), maxPlazo) - 1; t >= 0; t--) {
                if (slots[t] == null) {
                    slots[t] = o;
                    salida.add(new Asignacion(o, t + 1));
                    break;
                }
            }
        }
        return salida;
    }

    public static void main(String[] args) {
        var ordenes = new ArrayList<>(List.of(
            new Orden("OT-01", 2, 80), new Orden("OT-02", 1, 70),
            new Orden("OT-03", 2, 65), new Orden("OT-04", 3, 60),
            new Orden("OT-05", 3, 45), new Orden("OT-06", 4, 35)));
        programar(ordenes).forEach(System.out::println);
    }
}
