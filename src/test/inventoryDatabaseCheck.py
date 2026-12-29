"""Safe live checks through the signed-in preview; never creates a sale or changes stock."""
import asyncio
import json
import os
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={'width': 1280, 'height': 1800})
        page = await context.new_page()
        try:
            await page.goto('http://localhost:8080/', wait_until='domcontentloaded')
            await expect(page.get_by_role('button', name='Open menu', exact=True)).to_be_visible()
            session = json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())
            results = await page.evaluate('''async ({url,key,token}) => {
              const headers={'apikey':key,'Authorization':'Bearer '+token,'Content-Type':'application/json'};
              async function request(path,body) {
                const response=await fetch(url+path,{method:'POST',headers,body:JSON.stringify(body)});
                return {status:response.status,body:await response.json()};
              }
              const path='/rest/v1/rpc/apply_inventory_size_delta';
              return await Promise.all([
                request(path,{p_stock:{M:5,L:4},p_size:'M',p_delta:-2}),
                request(path,{p_stock:{M:3,L:4},p_size:'M',p_delta:2}),
                request(path,{p_stock:{},p_size:'M',p_delta:-2}),
                request(path,{p_stock:{M:1},p_size:'M',p_delta:-2}),
                request('/functions/v1/pos-operations',{action:'pos_sale',storeId:1,items:[]})
              ]);
            }''', {'url':os.environ['VITE_SUPABASE_URL'], 'key':os.environ['VITE_SUPABASE_PUBLISHABLE_KEY'], 'token':session['access_token']})
            assert results[0] == {'status':200,'body':{'M':3,'L':4}}
            assert results[1] == {'status':200,'body':{'M':5,'L':4}}
            assert results[2] == {'status':200,'body':{}}
            assert results[3]['status'] == 400 and 'Insufficient stock' in results[3]['body']['message']
            assert results[4]['status'] == 400 and results[4]['body']['error'] == 'No items in this sale.', results[4]
            print('PASS: exact deduction/restoration, unknown size preservation, oversell rejection, Admin sales access; no order created.')
        except Exception:
            print(await page.locator('body').aria_snapshot())
            raise
        finally:
            await browser.close()

asyncio.run(main())
