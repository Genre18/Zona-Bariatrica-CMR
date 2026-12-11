// Corrección única del costo de Nutrifath (2026-12-11): corrige la entrada y las ventas con 192.72
// sin tocar unidades, ni otros productos, ni repetir. Datos inventados.
const {crearEntorno,pruebas}=require('./entorno');
const {A}=crearEntorno();
const t=pruebas('Corrección costo Nutrifath');
const SID='mtuwt4457ra2n';
const base=()=>({config:{},clientes:[],stock:[{id:SID,cantidad:3,costoPromedio:192.72},{id:'otro',cantidad:5,costoPromedio:192.72}],
  movimientosStock:[{id:'mxdws8z72e5r7',tipo:'entrada',stockId:SID,cantidad:4,monto:770.88,fecha:'2026-12-07'},
    {id:'s1',tipo:'salida',stockId:SID,pedidoId:'p227',cantidad:1,costoUnit:192.72},
    {id:'s2',tipo:'salida',stockId:'otro',pedidoId:'potro',cantidad:1,costoUnit:192.72}],
  pedidos:[{id:'p227',items:[{stockId:SID,costoProveedorVenta:192.72}]},
    {id:'pvieja',items:[{stockId:SID,costoProveedorVenta:199.72}]},
    {id:'potro',items:[{stockId:'otro',costoProveedorVenta:192.72}]}]});
A.db=base();
A.aplicarCorreccionCostoNutrifath20261211();
let d=A.db;
t.ok('entrada del 7-dic pasa a 798.88',d.movimientosStock[0].monto===798.88);
t.ok('costo del producto pasa a 199.72',d.stock[0].costoPromedio===199.72);
t.ok('cantidad de unidades no cambia',d.stock[0].cantidad===3);
t.ok('venta con 192.72 pasa a 199.72 (ítem y salida)',d.pedidos[0].items[0].costoProveedorVenta===199.72&&d.movimientosStock[1].costoUnit===199.72);
t.ok('otro producto no se toca',d.stock[1].costoPromedio===192.72&&d.pedidos[2].items[0].costoProveedorVenta===192.72&&d.movimientosStock[2].costoUnit===192.72);
t.ok('queda marcada como aplicada',d.config.correccionesAplicadas.includes('costo-nutrifath-2026-12-11'));
d.stock[0].costoPromedio=192.72;
A.aplicarCorreccionCostoNutrifath20261211();
t.ok('no corre dos veces',A.db.stock[0].costoPromedio===192.72);
const x=base();x.movimientosStock[0].monto=500;A.db=x;
A.aplicarCorreccionCostoNutrifath20261211();
t.ok('si la entrada tiene otro monto, no toca nada',A.db.stock[0].costoPromedio===192.72&&A.db.pedidos[0].items[0].costoProveedorVenta===192.72&&!(A.db.config.correccionesAplicadas||[]).length);
t.fin();
