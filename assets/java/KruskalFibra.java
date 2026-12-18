import java.util.*;

public class KruskalFibra {
    record Arista(String a, String b, int costo) {}
    static class UnionFind {
        Map<String,String> padre = new HashMap<>();
        Map<String,Integer> tam = new HashMap<>();
        UnionFind(Collection<String> vertices) {
            for (String v : vertices) { padre.put(v,v); tam.put(v,1); }
        }
        String find(String x) {
            if (!padre.get(x).equals(x)) padre.put(x,find(padre.get(x)));
            return padre.get(x);
        }
        boolean unir(String a, String b) {
            String ra=find(a), rb=find(b);
            if (ra.equals(rb)) return false;
            if (tam.get(ra) < tam.get(rb)) { String t=ra; ra=rb; rb=t; }
            padre.put(rb,ra); tam.put(ra,tam.get(ra)+tam.get(rb));
            return true;
        }
    }
    static List<Arista> kruskal(Set<String> vertices, List<Arista> aristas) {
        aristas.sort(Comparator.comparingInt(Arista::costo));
        UnionFind uf=new UnionFind(vertices); List<Arista> mst=new ArrayList<>();
        for (Arista e : aristas) {
            if (uf.unir(e.a(),e.b())) mst.add(e);
            if (mst.size()==vertices.size()-1) break;
        }
        return mst;
    }
    public static void main(String[] args) {
        Set<String> v=new LinkedHashSet<>(List.of("Planta de control","Centro de telemetría","Reservorio de control","Sector de válvulas","Zonal operativa","Estación remota"));
        List<Arista> e=new ArrayList<>(List.of(new Arista("Centro de telemetría","Reservorio de control",2),new Arista("Planta de control","Reservorio de control",3),new Arista("Planta de control","Centro de telemetría",4),new Arista("Zonal operativa","Estación remota",4),new Arista("Reservorio de control","Sector de válvulas",5),new Arista("Centro de telemetría","Sector de válvulas",6),new Arista("Sector de válvulas","Zonal operativa",7),new Arista("Reservorio de control","Zonal operativa",8),new Arista("Sector de válvulas","Estación remota",9),new Arista("Centro de telemetría","Zonal operativa",10)));
        var mst=kruskal(v,e); mst.forEach(System.out::println);
        System.out.println("Costo total: "+mst.stream().mapToInt(Arista::costo).sum());
    }
}
