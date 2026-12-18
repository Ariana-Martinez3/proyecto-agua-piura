import java.util.BitSet;
import java.util.HashSet;
import java.util.Set;

public class FiltroBloom {
    private static final int M = 32;
    private final BitSet bits = new BitSet(M);
    private final Set<String> exactos = new HashSet<>();

    private int[] posiciones(String id) {
        int suma = 0, ponderada = 0;
        for (int i = 0; i < id.length(); i++) {
            int c = id.charAt(i);
            suma += c;
            ponderada += (i + 1) * c;
        }
        int h1 = suma % M, h2 = ponderada % M;
        return new int[]{h1, h2, (h1 + 3 * h2 + 1) % M};
    }

    public void insertar(String id) {
        for (int p : posiciones(id)) bits.set(p);
        exactos.add(id);
    }
    public boolean posiblementeContiene(String id) {
        for (int p : posiciones(id)) if (!bits.get(p)) return false;
        return true;
    }
    public boolean verificarExacto(String id) { return exactos.contains(id); }

    public static void main(String[] args) {
        FiltroBloom f = new FiltroBloom();
        for (String id : new String[]{"PIU-CAU-001", "PIU-CAU-002", "PIU-PRE-014"}) f.insertar(id);
        String consulta = "PIU-CAU-019";
        System.out.println("Bloom: " + f.posiblementeContiene(consulta));
        System.out.println("Exacto: " + f.verificarExacto(consulta));
    }
}
