import java.util.*;

public class PrimTuberias {
    record Arista(String desde, String hacia, int km) {}
    static List<Arista> prim(String inicio, Map<String,List<Arista>> ady) {
        Set<String> dentro=new HashSet<>(); dentro.add(inicio);
        PriorityQueue<Arista> frontera=new PriorityQueue<>(Comparator.comparingInt(Arista::km));
        frontera.addAll(ady.get(inicio)); List<Arista> mst=new ArrayList<>();
        while (!frontera.isEmpty() && dentro.size()<ady.size()) {
            Arista e=frontera.poll();
            if (dentro.contains(e.hacia())) continue;
            dentro.add(e.hacia()); mst.add(e);
            for (Arista siguiente : ady.get(e.hacia()))
                if (!dentro.contains(siguiente.hacia())) frontera.add(siguiente);
        }
        if (dentro.size()!=ady.size()) throw new IllegalArgumentException("Grafo desconectado");
        return mst;
    }
    static void agregar(Map<String,List<Arista>> g,String a,String b,int km) {
        g.get(a).add(new Arista(a,b,km)); g.get(b).add(new Arista(b,a,km));
    }
    public static void main(String[] args) {
        Map<String,List<Arista>> g=new LinkedHashMap<>();
        for(String v:List.of("Estación de abastecimiento","Sector A","Sector B","Sector C","Sector D","Sector E")) g.put(v,new ArrayList<>());
        agregar(g,"Estación de abastecimiento","Sector A",7); agregar(g,"Estación de abastecimiento","Sector B",4); agregar(g,"Estación de abastecimiento","Sector C",9);
        agregar(g,"Sector A","Sector B",2); agregar(g,"Sector A","Sector C",6); agregar(g,"Sector A","Sector D",8); agregar(g,"Sector B","Sector C",5);
        agregar(g,"Sector B","Sector D",10); agregar(g,"Sector C","Sector D",3); agregar(g,"Sector C","Sector E",11); agregar(g,"Sector D","Sector E",4); agregar(g,"Sector B","Sector E",12);
        var mst=prim("Estación de abastecimiento",g); mst.forEach(System.out::println);
        System.out.println("Total: "+mst.stream().mapToInt(Arista::km).sum()+" km equivalentes simulados");
    }
}
