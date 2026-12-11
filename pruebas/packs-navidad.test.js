// Packs Navidad 2026 (web nv1..nv9): cada pack de la web se traduce a sus productos de Stock
// (para descontar stock) y, si falta un componente, la web lo recibe como agotado (y lo oculta).
const {crearEntorno,pruebas}=require('./entorno');
const {A}=crearEntorno();
const t=pruebas('Packs Navidad');

const cod=['BN-PL-FR-1L','BN-PL-MR-1L','BN-PP-VA-15','BN-PP-CH-15','BN-FB-SB-320','BN-MG-MV-120','BN-CP-AR-500',
  'BN-MG-BT-90','BN-MG-HC-30','BN-MG-B12-90','BF-MM-BM-120','RG-PL-NA','RG-PL-NE','GEN-PP-NE'];
function dbCon(cantidades){
  const stock=cod.map((c,i)=>({id:'s'+i,codigo:c,marca:'Marca A',producto:c,cantidad:cantidades[c]??5,activo:true}));
  stock.push({id:'snf',codigo:'NF-1',marca:'Marca A',producto:'Whey Isolate Nutrifath',cantidad:cantidades.NUTRIFATH??5,activo:true});
  return {config:{modalidadMarca:{'Marca A':'consignacion'}},stock,pedidos:[]};
}
const id=c=>A.db.stock.find(s=>s.codigo===c).id;

A.db=dbCon({});
// Doble Inicio: READY (1er sabor) + líquida B&N (2do sabor) + fibra
let r=A.traducirItemsWeb([{id:'nv7',qty:1,notas:'READY-GDC: Naranja · Proteína Líquida B&N: Fresa'}]);
t.ok('Doble Inicio se traduce completo',r.faltan.length===0&&r.lineas.length===3,r);
t.ok('Doble Inicio usa READY naranja',r.lineas.some(l=>l.stockId===id('RG-PL-NA')));
t.ok('Doble Inicio usa líquida fresa',r.lineas.some(l=>l.stockId===id('BN-PL-FR-1L')));
// Inicio x2: 2 líquidas + fibra, cantidad 2
r=A.traducirItemsWeb([{id:'nv1',qty:2,notas:'Proteína Líquida 1: Maracumango · Proteína Líquida 2: Maracumango'}]);
t.ok('Inicio x2 → 4 maracumango + 2 fibras',r.lineas.find(l=>l.stockId===id('BN-PL-MR-1L')).cantidad===4&&r.lineas.find(l=>l.stockId===id('BN-FB-SB-320')).cantidad===2,r);
// Packs sin sabor
['nv3','nv8','nv9'].forEach(p=>{
  r=A.traducirItemsWeb([{id:p,qty:1,notas:''}]);
  t.ok(p+' se traduce a 3 productos',r.faltan.length===0&&r.lineas.length===3,r);
});
r=A.traducirItemsWeb([{id:'nv5',qty:1,notas:'Proteína en Polvo: Chocolate'}]);
t.ok('Completo → 5 productos con polvo chocolate',r.lineas.length===5&&r.lineas.some(l=>l.stockId===id('BN-PP-CH-15')),r);

// Disponibilidad: con todo en stock ningún pack Navidad sale agotado
let d=A.calcularDisponibilidadWeb();
t.ok('con stock, ningún nv agotado',!d.agotados.some(x=>/^nv/.test(x)),d.agotados);
// Sin colágeno: se ocultan los que lo llevan (Recuperación, Cabello, Completo, Fusion Power, Cabello Pro)
A.db=dbCon({'BN-CP-AR-500':0});
d=A.calcularDisponibilidadWeb();
t.ok('sin colágeno → nv2, nv3, nv5, nv6, nv9 agotados',['nv2','nv3','nv5','nv6','nv9'].every(x=>d.agotados.includes(x)),d.agotados);
t.ok('sin colágeno → Inicio y Vitalidad siguen',!d.agotados.includes('nv1')&&!d.agotados.includes('nv4'),d.agotados);
// Sin READY neutro: Doble Inicio sigue (queda naranja) pero se bloquea el sabor
A.db=dbCon({'RG-PL-NE':0});
d=A.calcularDisponibilidadWeb();
t.ok('sin READY neutro → Doble Inicio sigue, sabor neutro bloqueado',!d.agotados.includes('nv7')&&(d.sabores.nv7||[]).includes('neutro'),d);
A.db=dbCon({'RG-PL-NE':0,'RG-PL-NA':0});
d=A.calcularDisponibilidadWeb();
t.ok('sin ningún READY → Doble Inicio agotado',d.agotados.includes('nv7'),d.agotados);
// Inicio necesita 2 líquidas
A.db=dbCon({'BN-PL-FR-1L':1,'BN-PL-MR-1L':0});
d=A.calcularDisponibilidadWeb();
t.ok('con 1 sola líquida → Inicio agotado',d.agotados.includes('nv1'),d.agotados);


// Descuento compartido (decisión de Roberto 11-12-2026): Fusion y Nutrifath comparten el
// descuento del pack con el Dr. (baja su precio); B&N, Ready y Geno lo absorbe solo Zona.
const precios={"BF-MM-BM-120":280,"BN-PP-VA-15":280,"BN-CP-AR-500":150,"BN-MG-MV-120":150,"BN-MG-B12-90":150,"RG-PL-NA":199,"BN-PL-FR-1L":200,"BN-FB-SB-320":85,"GEN-PP-NE":180,"BN-MG-BT-90":150};
A.db=dbCon({});
A.db.stock.forEach(st=>{st.precioVenta=precios[st.codigo]||150;
  st.marca=/^BF-/.test(st.codigo)?"Bariatric Fusion":/^BN-/.test(st.codigo)?"Bari&Nutrition":"Safie Pharma";});
A.db.stock.find(x=>x.id==="snf").marca="Nutrifath";A.db.stock.find(x=>x.id==="snf").precioVenta=295;
let rb=A.rebajasPackCompartidas([{id:"nv6",qty:1,precio:665,notas:"Proteína en Polvo: Vainilla"}]);
t.ok("Fusion Power: Fusion baja 45×280/710 = 17.75",Math.abs(rb[id("BF-MM-BM-120")]-45*280/710)<1e-9,rb);
t.ok("Fusion Power: B&N no baja (lo pone Zona)",Object.keys(rb).length===1,rb);
rb=A.rebajasPackCompartidas([{id:"nv6",qty:2,precio:665,notas:"Proteína en Polvo: Vainilla"}]);
t.ok("2 Fusion Power: rebaja doble",Math.abs(rb[id("BF-MM-BM-120")]-2*45*280/710)<1e-9,rb);
rb=A.rebajasPackCompartidas([{id:"nv8",qty:1,precio:550}]);
t.ok("Neutra Plus: Nutrifath baja 45×295/595",Math.abs(rb.snf-45*295/595)<1e-9,rb);
rb=A.rebajasPackCompartidas([{id:"nv7",qty:1,precio:460,notas:"READY-GDC: Naranja · Proteína Líquida B&N: Fresa"}]);
t.ok("Doble Inicio (Ready): nada baja, lo pone Zona",Object.keys(rb).length===0,rb);
rb=A.rebajasPackCompartidas([{id:"nv9",qty:1,precio:435}]);
t.ok("Cabello Pro (Geno): nada baja, lo pone Zona",Object.keys(rb).length===0,rb);
rb=A.rebajasPackCompartidas([{id:"bf2",qty:1,precio:280},{id:"oferta3",qty:1,precio:550}]);
t.ok("Productos sueltos y ofertas x2: no se tocan",Object.keys(rb).length===0,rb);

t.fin();
