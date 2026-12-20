import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { comprasWebActivas } from "@/lib/compras";

type Sql = NonNullable<ReturnType<typeof getDb>>;

/*
 * Pedidos de la web. La tabla pedidos_web la lee y gestiona el TPV (pestaña P.WEB).
 *
 * Stock: la web NO cambia la tabla productos. Al comprar, comprueba que hay unidades
 * (stock de Neon menos lo apartado en otros pedidos que el TPV aún no ha descontado).
 * El TPV descuenta el stock al recibir el pedido y marca stock_en_neon cuando el stock
 * nuevo ya está en Neon; desde ese momento el pedido deja de contar como "apartado".
 */

let tablaLista = false;
async function asegurarTabla(sql: Sql) {
  if (tablaLista) return;
  await sql.query(`
    CREATE TABLE IF NOT EXISTS pedidos_web (
      id varchar PRIMARY KEY,
      numero_pedido varchar,
      cliente_nombre text,
      cliente_email text,
      cliente_telefono text,
      entrega_tipo varchar,
      direccion text,
      ciudad text,
      codigo_postal varchar,
      metodo_pago varchar,
      total numeric(10,2),
      items jsonb,
      estado varchar DEFAULT 'pendiente',
      notas text,
      created_at timestamptz DEFAULT NOW(),
      updated_at timestamptz DEFAULT NOW()
    )
  `);
  // Si la tabla ya existía sin estas columnas, se añaden sin inventar datos a los pedidos antiguos
  await sql.query(`ALTER TABLE pedidos_web ADD COLUMN IF NOT EXISTS created_at timestamptz`);
  await sql.query(`ALTER TABLE pedidos_web ADD COLUMN IF NOT EXISTS updated_at timestamptz`);
  await sql.query(`ALTER TABLE pedidos_web ADD COLUMN IF NOT EXISTS bizum_telefono text`);
  // gestion_stock: solo los pedidos nuevos (con esta marca) mueven stock. Los antiguos no.
  await sql.query(`ALTER TABLE pedidos_web ADD COLUMN IF NOT EXISTS gestion_stock boolean`);
  await sql.query(`ALTER TABLE pedidos_web ADD COLUMN IF NOT EXISTS stock_descontado boolean`);
  await sql.query(`ALTER TABLE pedidos_web ADD COLUMN IF NOT EXISTS stock_en_neon boolean`);
  tablaLista = true;
}

/** Teléfono de la tienda tal como está en Ajustes del TPV (lo sube el TPV a configuracion_web). */
async function telefonoTienda(sql: Sql): Promise<string> {
  try {
    const rows = (await sql.query(
      "SELECT clave, valor FROM configuracion_web WHERE lower(clave) IN ('telefono', 'phone')"
    )) as { clave: string; valor: string | null }[];
    const v = rows.map((r) => String(r.valor || "").trim()).find((x) => x.length > 0);
    return v || "";
  } catch {
    return "";
  }
}

const recortar = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

type FilaProducto = {
  id: string;
  nombre: string | null;
  precio_venta: number | string | null;
  stock_actual: number | string | null;
  es_servicio: boolean | null;
  accion_agotado: string | null;
  categoria_label?: string | null;
  publicado_web?: boolean | null;
  archivado?: boolean | null;
};

type LineaPedido = { id: string; nombre: string; precio: number; cantidad: number; esServicio: boolean; categoria: string };

function leerItems(raw: unknown): { id: string; cantidad: number }[] {
  let arr: unknown = raw;
  if (typeof raw === "string") {
    try { arr = JSON.parse(raw); } catch { arr = []; }
  }
  if (!Array.isArray(arr)) return [];
  return arr.map((it: { product?: { id?: string }; id?: string; quantity?: number; cantidad?: number }) => ({
    id: String(it?.product?.id ?? it?.id ?? ""),
    cantidad: Math.max(0, Math.floor(Number(it?.quantity ?? it?.cantidad ?? 0)) || 0),
  }));
}

/** Pedidos que todavía apartan unidades (el TPV aún no ha dejado el stock descontado en Neon), por orden de llegada. */
async function pedidosQueApartan(sql: Sql) {
  return (await sql.query(
    `SELECT id, items FROM pedidos_web
      WHERE gestion_stock IS TRUE AND stock_en_neon IS NOT TRUE AND COALESCE(estado, 'pendiente') <> 'cancelado'
      ORDER BY created_at ASC, id ASC`
  )) as { id: string; items: unknown }[];
}

const stockNum = (v: unknown) => Math.floor(Number(v) || 0);
const controlaStock = (p: FilaProducto) => !p.es_servicio && p.accion_agotado !== "bajo_encargo";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      items,
      deliveryType,
      clientName,
      clientEmail,
      clientPhone,
      clientAddress,
      clientCity,
      clientPostalCode,
      paymentMethod,
      notes,
      bizumPhoneFrom,
    } = body;

    // Validación básica
    if (!items || !Array.isArray(items) || items.length === 0 || items.length > 200) {
      return NextResponse.json({ success: false, message: "La cesta está vacía" }, { status: 400 });
    }

    if (!clientName || !clientEmail || !clientPhone) {
      return NextResponse.json({ success: false, message: "Faltan datos de contacto obligatorios" }, { status: 400 });
    }

    const sql = getDb();
    if (!sql) {
      console.error("[Pedido] Sin base de datos configurada: no se puede guardar el pedido.");
      return NextResponse.json(
        { success: false, message: "Ahora mismo no podemos registrar pedidos. Por favor, llámanos o escríbenos por WhatsApp." },
        { status: 503 }
      );
    }

    // Compras cerradas desde el TPV (pestaña P.WEB): no se aceptan pedidos
    if (!(await comprasWebActivas(sql))) {
      return NextResponse.json(
        { success: false, message: "Ahora mismo la compra online está en pausa. Consúltanos en tienda, por teléfono o por WhatsApp." },
        { status: 403 }
      );
    }

    // Cantidades pedidas por producto (se juntan líneas repetidas)
    const pedidas = new Map<string, number>();
    for (const it of leerItems(items)) {
      if (!it.id || it.cantidad <= 0) continue;
      pedidas.set(it.id, Math.min(999, (pedidas.get(it.id) || 0) + it.cantidad));
    }
    if (pedidas.size === 0) {
      return NextResponse.json({ success: false, message: "La cesta está vacía" }, { status: 400 });
    }
    const ids = Array.from(pedidas.keys());

    let orderId = "";
    let total = 0;
    const pedidoId = `ped-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      await asegurarTabla(sql);

      // Precios y stock reales (nunca los que manda el navegador)
      const productos = (await sql.query(
        `SELECT id, nombre, precio_venta, stock_actual, es_servicio, accion_agotado, categoria_label, publicado_web, archivado
           FROM productos WHERE id = ANY($1)`,
        [ids]
      )) as FilaProducto[];
      const porId = new Map(productos.map((p) => [String(p.id), p]));

      if (ids.some((id) => { const p = porId.get(id); return !p || p.publicado_web === false || p.archivado === true; })) {
        return NextResponse.json(
          { success: false, message: "Algún artículo de tu cesta ya no está a la venta. Quítalo de la cesta y vuelve a intentarlo." },
          { status: 409 }
        );
      }

      // Comprobar stock: stock en Neon menos lo apartado en otros pedidos
      const apartadas = new Map<string, number>();
      for (const ped of await pedidosQueApartan(sql)) {
        for (const l of leerItems(ped.items)) apartadas.set(l.id, (apartadas.get(l.id) || 0) + l.cantidad);
      }
      const faltas: string[] = [];
      for (const id of ids) {
        const p = porId.get(id)!;
        if (!controlaStock(p)) continue;
        const libres = stockNum(p.stock_actual) - (apartadas.get(id) || 0);
        if ((pedidas.get(id) || 0) > libres) {
          faltas.push(libres > 0 ? `${p.nombre}: solo ${libres === 1 ? "queda 1 unidad" : `quedan ${libres} unidades`}` : `${p.nombre}: agotado`);
        }
      }
      if (faltas.length > 0) {
        return NextResponse.json(
          { success: false, message: `Lo sentimos, no hay unidades suficientes. ${faltas.join(". ")}. Ajusta la cesta y vuelve a intentarlo.` },
          { status: 409 }
        );
      }

      const lineas: LineaPedido[] = ids.map((id) => {
        const p = porId.get(id)!;
        return {
          id,
          nombre: String(p.nombre || "Artículo"),
          precio: Math.round((Number(p.precio_venta) || 0) * 100) / 100,
          cantidad: pedidas.get(id) || 1,
          esServicio: Boolean(p.es_servicio),
          categoria: String(p.categoria_label || ""),
        };
      });
      total = Math.round(lineas.reduce((s, l) => s + l.precio * l.cantidad, 0) * 100) / 100;
      const itemsGuardar = lineas.map((l) => ({
        product: { id: l.id, name: l.nombre, price: l.precio, categoryLabel: l.categoria, esServicio: l.esServicio },
        quantity: l.cantidad,
      }));

      // Código de pedido: el cliente lo pone en el concepto del Bizum y la dueña lo busca en P.WEB.
      orderId = `BYN-${Math.floor(10000 + Math.random() * 90000)}`;
      for (let intento = 0; intento < 8; intento++) {
        const usado = (await sql.query("SELECT 1 FROM pedidos_web WHERE numero_pedido = $1 LIMIT 1", [orderId])) as unknown[];
        if (usado.length === 0) break;
        orderId = `BYN-${Math.floor(10000 + Math.random() * 90000)}`;
      }

      const metodo = recortar(paymentMethod || "tienda", 30);
      await sql.query(
        `INSERT INTO pedidos_web (
          id, numero_pedido, cliente_nombre, cliente_email, cliente_telefono,
          entrega_tipo, direccion, ciudad, codigo_postal, metodo_pago,
          total, items, estado, notas, bizum_telefono, gestion_stock, stock_descontado, stock_en_neon, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, true, false, false, clock_timestamp(), clock_timestamp())`,
        [
          pedidoId,
          orderId,
          recortar(clientName, 200),
          recortar(clientEmail, 200),
          recortar(clientPhone, 50),
          recortar(deliveryType || "tienda", 30),
          recortar(clientAddress, 300),
          recortar(clientCity, 100),
          recortar(clientPostalCode, 20),
          metodo,
          total,
          JSON.stringify(itemsGuardar),
          "pendiente",
          recortar(notes, 2000),
          metodo === "bizum" ? recortar(bizumPhoneFrom || clientPhone, 50) : "",
        ]
      );

      // Dos personas comprando la última unidad a la vez: tras guardar, se repasa en orden de llegada.
      // Si este pedido llegó después y ya no hay unidades para él, se retira y se avisa al cliente.
      const restantes = new Map<string, number>();
      for (const id of ids) {
        const p = porId.get(id)!;
        if (controlaStock(p)) restantes.set(id, stockNum(p.stock_actual));
      }
      let sinUnidades = false;
      for (const ped of await pedidosQueApartan(sql)) {
        for (const l of leerItems(ped.items)) {
          if (!restantes.has(l.id)) continue;
          const quedan = (restantes.get(l.id) || 0) - l.cantidad;
          restantes.set(l.id, quedan);
          if (ped.id === pedidoId && quedan < 0) sinUnidades = true;
        }
        if (ped.id === pedidoId) break;
      }
      if (sinUnidades) {
        await sql.query("DELETE FROM pedidos_web WHERE id = $1", [pedidoId]);
        return NextResponse.json(
          { success: false, message: "Lo sentimos, alguien acaba de comprar las últimas unidades de un artículo de tu cesta. Ajusta la cesta y vuelve a intentarlo." },
          { status: 409 }
        );
      }
    } catch (dbErr) {
      console.error("[Pedido] No se pudo guardar el pedido en Neon:", dbErr);
      const tel = await telefonoTienda(sql);
      return NextResponse.json(
        {
          success: false,
          message: tel
            ? `No hemos podido registrar tu pedido. Inténtalo de nuevo o llámanos al ${tel}.`
            : "No hemos podido registrar tu pedido. Inténtalo de nuevo en unos minutos.",
        },
        { status: 500 }
      );
    }

    const orderDate = new Date().toLocaleString("es-ES", {
      timeZone: "Europe/Madrid",
      dateStyle: "medium",
      timeStyle: "short",
    });

    return NextResponse.json({
      success: true,
      orderId,
      orderDate,
      total,
      bizumPhone: await telefonoTienda(sql),
      message: "Pedido registrado con éxito",
    });
  } catch (error) {
    console.error("Error al procesar el pedido:", error);
    return NextResponse.json({ success: false, message: "Error interno al procesar el pedido" }, { status: 500 });
  }
}
