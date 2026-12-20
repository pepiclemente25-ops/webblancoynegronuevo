import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { comprasWebActivas } from "@/lib/compras";

type Sql = NonNullable<ReturnType<typeof getDb>>;

// La tabla la lee el TPV (apartado "Pedidos web"). Se crea aquí por si aún no existe,
// una sola vez por arranque del servidor.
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
  // Si la tabla ya existía sin fechas, se añaden sin inventar fecha a los pedidos antiguos (quedan vacías)
  await sql.query(`ALTER TABLE pedidos_web ADD COLUMN IF NOT EXISTS created_at timestamptz`);
  await sql.query(`ALTER TABLE pedidos_web ADD COLUMN IF NOT EXISTS updated_at timestamptz`);
  // Teléfono desde el que el cliente hace el Bizum (lo ve y lo puede corregir la dueña en P.WEB)
  await sql.query(`ALTER TABLE pedidos_web ADD COLUMN IF NOT EXISTS bizum_telefono text`);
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

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      items,
      total,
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
      return NextResponse.json(
        { success: false, message: "La cesta está vacía" },
        { status: 400 }
      );
    }

    if (!clientName || !clientEmail || !clientPhone) {
      return NextResponse.json(
        { success: false, message: "Faltan datos de contacto obligatorios" },
        { status: 400 }
      );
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

    // Código de pedido: el cliente lo pone en el concepto del Bizum y la dueña lo busca en P.WEB del TPV.
    // 5 cifras, y se comprueba que no esté ya usado.
    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    let orderId = `BYN-${randomSuffix}`;
    const orderDate = new Date().toLocaleString("es-ES", {
      timeZone: "Europe/Madrid",
      dateStyle: "medium",
      timeStyle: "short",
    });

    // Guardar el pedido. Si no se guarda, el cliente lo sabe (antes se le decía "recibido" aunque fallara).
    try {
      await asegurarTabla(sql);
      for (let intento = 0; intento < 8; intento++) {
        const usado = (await sql.query("SELECT 1 FROM pedidos_web WHERE numero_pedido = $1 LIMIT 1", [orderId])) as unknown[];
        if (usado.length === 0) break;
        orderId = `BYN-${Math.floor(10000 + Math.random() * 90000)}`;
      }
      await sql.query(
        `INSERT INTO pedidos_web (
          id, numero_pedido, cliente_nombre, cliente_email, cliente_telefono,
          entrega_tipo, direccion, ciudad, codigo_postal, metodo_pago,
          total, items, estado, notas, bizum_telefono, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW(), NOW())`,
        [
          `ped-${Date.now()}-${randomSuffix}`,
          orderId,
          recortar(clientName, 200),
          recortar(clientEmail, 200),
          recortar(clientPhone, 50),
          recortar(deliveryType || "tienda", 30),
          recortar(clientAddress, 300),
          recortar(clientCity, 100),
          recortar(clientPostalCode, 20),
          recortar(paymentMethod || "tienda", 30),
          Number(total) || 0,
          JSON.stringify(items),
          "pendiente",
          recortar(notes, 2000),
          paymentMethod === "bizum" ? recortar(bizumPhoneFrom || clientPhone, 50) : "",
        ]
      );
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

    return NextResponse.json({
      success: true,
      orderId,
      orderDate,
      bizumPhone: await telefonoTienda(sql),
      message: "Pedido registrado con éxito",
    });
  } catch (error) {
    console.error("Error al procesar el pedido:", error);
    return NextResponse.json(
      { success: false, message: "Error interno al procesar el pedido" },
      { status: 500 }
    );
  }
}
