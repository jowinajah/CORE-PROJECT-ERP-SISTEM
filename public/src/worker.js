export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const method = request.method;

    // 1. ENDPOINT API: DATA RESELLER & MITRA (/api/resellers)
    if (url.pathname === '/api/resellers') {
      try {
        if (method === 'GET') {
          const { results: resellers } = await env.DB
            .prepare('SELECT * FROM resellers ORDER BY updated_at DESC')
            .all();
          const { results: orders } = await env.DB
            .prepare('SELECT * FROM reseller_orders ORDER BY updated_at DESC')
            .all();

          const ordersByReseller = {};
          for (const o of orders) {
            if (!ordersByReseller[o.reseller_id]) ordersByReseller[o.reseller_id] = [];
            ordersByReseller[o.reseller_id].push({
              id: o.id,
              poName: o.po_name,
              model: o.model,
              qty: Number(o.qty),
              totalPrice: Number(o.total_price),
              deadline: o.deadline,
              commission: Number(o.commission),
            });
          }

          const formatted = resellers.map((r) => ({
            id: r.id,
            name: r.name,
            storeName: r.store_name,
            tier: r.tier,
            phone: r.phone,
            city: r.city,
            status: r.status,
            joinDate: r.join_date,
            monthlyTarget: Number(r.monthly_target),
            orders: ordersByReseller[r.id] || [],
          }));

          return Response.json({ data: formatted });
        }

        if (method === 'POST') {
          const body = await request.json();
          await env.DB
            .prepare(`
              INSERT INTO resellers (id, name, store_name, tier, phone, city, status, join_date, monthly_target, updated_by, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            `)
            .bind(
              body.id,
              body.name,
              body.storeName,
              body.tier || 'Bronze',
              body.phone,
              body.city,
              body.status || 'Aktif',
              body.joinDate,
              Number(body.monthlyTarget || 10000000),
              body.updatedBy || 'System'
            )
            .run();
          return Response.json({ success: true }, { status: 201 });
        }

        if (method === 'PUT') {
          const body = await request.json();
          await env.DB
            .prepare(`
              UPDATE resellers
              SET name = ?, store_name = ?, tier = ?, phone = ?, city = ?, status = ?, join_date = ?, monthly_target = ?, updated_by = ?, updated_at = datetime('now')
              WHERE id = ?
            `)
            .bind(
              body.name,
              body.storeName,
              body.tier,
              body.phone,
              body.city,
              body.status,
              body.joinDate,
              Number(body.monthlyTarget || 10000000),
              body.updatedBy || 'System',
              body.id
            )
            .run();
          return Response.json({ success: true });
        }

        if (method === 'DELETE') {
          const id = url.searchParams.get('id');
          await env.DB.prepare('DELETE FROM reseller_orders WHERE reseller_id = ?').bind(id).run();
          await env.DB.prepare('DELETE FROM resellers WHERE id = ?').bind(id).run();
          return Response.json({ success: true });
        }
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    // 2. ENDPOINT API: PO & PESANAN MITRA (/api/reseller-orders)
    if (url.pathname === '/api/reseller-orders') {
      try {
        if (method === 'POST') {
          const body = await request.json();
          await env.DB
            .prepare(`
              INSERT INTO reseller_orders (id, reseller_id, po_name, model, qty, total_price, deadline, commission, updated_by, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            `)
            .bind(
              body.id,
              body.resellerId,
              body.poName,
              body.model,
              Number(body.qty || 0),
              Number(body.totalPrice || 0),
              body.deadline,
              Number(body.commission || 0),
              body.updatedBy || 'System'
            )
            .run();
          return Response.json({ success: true }, { status: 201 });
        }

        if (method === 'PUT') {
          const body = await request.json();
          await env.DB
            .prepare(`
              UPDATE reseller_orders
              SET po_name = ?, model = ?, qty = ?, total_price = ?, deadline = ?, commission = ?, updated_by = ?, updated_at = datetime('now')
              WHERE id = ?
            `)
            .bind(
              body.poName,
              body.model,
              Number(body.qty || 0),
              Number(body.totalPrice || 0),
              body.deadline,
              Number(body.commission || 0),
              body.updatedBy || 'System',
              body.id
            )
            .run();
          return Response.json({ success: true });
        }

        if (method === 'DELETE') {
          const id = url.searchParams.get('id');
          await env.DB.prepare('DELETE FROM reseller_orders WHERE id = ?').bind(id).run();
          return Response.json({ success: true });
        }
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    // 3. TAMPILKAN HALAMAN WEBSITE REACT (STATIC ASSETS)
    return env.ASSETS.fetch(request);
  },
};
