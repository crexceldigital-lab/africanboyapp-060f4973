// Public product catalog feed for Meta Commerce Manager (Instagram Shopping, catalog ads).
// Lists active products with public details only; purchasing prices are never read here.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const SITE_URL = (Deno.env.get('SITE_URL') || 'https://africanboy.africa').replace(/\/+$/, '');
const CATALOG_STORE_ID = 1; // African Boy Tanzania: the store the online shop sells from
const PAGE = 500;

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const absolute = (url: string) => (/^https?:\/\//i.test(url) ? url : `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`);
const money = (n: number) => `${Number(n).toFixed(2)} TZS`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    const products: any[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await db
        .from('products')
        .select('id,name,description,price,sale_price,on_sale,category,subcategory,image_url,sku,colors')
        .eq('status', 'active')
        .order('id')
        .range(from, from + PAGE - 1);
      if (error) throw new Error(error.message);
      products.push(...(data || []));
      if (!data || data.length < PAGE) break;
    }

    const stock = new Map<string, number>();
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await db
        .from('product_store_availability')
        .select('product_id,stock_quantity')
        .eq('store_id', CATALOG_STORE_ID)
        .order('product_id')
        .range(from, from + PAGE - 1);
      if (error) throw new Error(error.message);
      for (const row of data || []) stock.set(String(row.product_id), Number(row.stock_quantity) || 0);
      if (!data || data.length < PAGE) break;
    }

    const items = products
      .filter((p) => p.name && p.image_url && Number(p.price) > 0)
      .map((p) => {
        const price = Number(p.price);
        const sale = p.on_sale && Number(p.sale_price) > 0 && Number(p.sale_price) < price ? Number(p.sale_price) : null;
        const color = Array.isArray(p.colors) && p.colors[0]?.name ? String(p.colors[0].name) : '';
        const type = [p.category, p.subcategory].filter(Boolean).join(' > ');
        const description = String(p.description || '').trim() || `${p.name} by African Boy.`;
        return [
          '<item>',
          `<g:id>${esc(p.id)}</g:id>`,
          `<g:title>${esc(String(p.name).slice(0, 200))}</g:title>`,
          `<g:description>${esc(description.slice(0, 5000))}</g:description>`,
          `<g:link>${esc(`${SITE_URL}/shop?product=${encodeURIComponent(p.id)}`)}</g:link>`,
          `<g:image_link>${esc(absolute(String(p.image_url)))}</g:image_link>`,
          `<g:availability>${(stock.get(String(p.id)) || 0) > 0 ? 'in stock' : 'out of stock'}</g:availability>`,
          '<g:condition>new</g:condition>',
          `<g:price>${money(price)}</g:price>`,
          sale ? `<g:sale_price>${money(sale)}</g:sale_price>` : '',
          '<g:brand>African Boy</g:brand>',
          p.sku ? `<g:mpn>${esc(p.sku)}</g:mpn>` : '',
          color ? `<g:color>${esc(color)}</g:color>` : '',
          type ? `<g:product_type>${esc(type)}</g:product_type>` : '',
          '<g:google_product_category>Apparel &amp; Accessories</g:google_product_category>',
          '</item>',
        ].filter(Boolean).join('');
      });

    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>' +
      '<title>African Boy</title>' +
      `<link>${SITE_URL}</link>` +
      '<description>African Boy product catalog</description>' +
      items.join('') +
      '</channel></rss>';

    return new Response(req.method === 'HEAD' ? null : xml, {
      headers: { ...corsHeaders, 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' },
    });
  } catch (err) {
    console.error('meta-product-feed failed:', err);
    return new Response(JSON.stringify({ error: 'Could not build the product feed' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
