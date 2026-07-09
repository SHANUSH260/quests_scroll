import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const maxDuration = 60;

interface TextItem { str:string; x:number; y:number; width:number; height:number; }
interface ParsedSection { title:string; topics:string[]; }

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File|null;
    if(!file) return NextResponse.json({error:'No file provided'},{status:400});
    if(file.size>20*1024*1024) return NextResponse.json({error:'PDF too large (max 20MB)'},{status:400});
    const buffer = Buffer.from(await file.arrayBuffer());
    if(!buffer.length) return NextResponse.json({error:'Empty file'},{status:400});

    let pdfjsLib: any;
    try { pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs'); }
    catch { try { pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js'); } catch { return NextResponse.json({error:'PDF library unavailable'},{status:500}); } }

    let doc: any;
    try {
      doc = await pdfjsLib.getDocument({data:new Uint8Array(buffer),useWorkerFetch:false,isEvalSupported:false,useSystemFonts:true,disableFontFace:true}).promise;
    } catch(e:any) {
      const m=e.message||'';
      if(m.includes('Invalid')||m.includes('Missing')) return NextResponse.json({error:'Invalid or corrupted PDF'},{status:400});
      if(m.includes('password')) return NextResponse.json({error:'PDF is password-protected'},{status:400});
      throw e;
    }

    const numPages=Math.min(doc.numPages,50);
    if(!numPages) return NextResponse.json({error:'PDF has no readable pages'},{status:400});

    const allItems: TextItem[][]=[];
    for(let p=1;p<=numPages;p++){
      try{
        const page=await doc.getPage(p);
        const content=await page.getTextContent();
        allItems.push(content.items.filter((it:any)=>it.str?.trim()).map((it:any)=>({str:it.str,x:Math.round(it.transform[4]),y:Math.round(it.transform[5]),width:it.width||0,height:it.height||0})));
      }catch{allItems.push([]);}
    }

    const totalItems=allItems.reduce((s,p)=>s+p.length,0);
    if(!totalItems) return NextResponse.json({error:'No readable text found. This may be a scanned PDF — try copy-pasting text into the Type Topics option instead.'},{status:422});

    return NextResponse.json({sections:extractStructure(allItems),pageCount:numPages,itemCount:totalItems});
  } catch(err:any) {
    console.error('[parse-pdf]',err);
    return NextResponse.json({error:err.message||'Failed to parse PDF'},{status:500});
  }
}

function groupRows(items:TextItem[]):TextItem[][]{
  if(!items.length) return [];
  const sorted=[...items].sort((a,b)=>(b.y-a.y)||(a.x-b.x));
  const rows:TextItem[][]=[];
  let cur:TextItem[]=[sorted[0]];
  for(let i=1;i<sorted.length;i++){
    if(Math.abs(sorted[i].y-cur[cur.length-1].y)<=4) cur.push(sorted[i]);
    else{rows.push([...cur].sort((a,b)=>a.x-b.x));cur=[sorted[i]];}
  }
  rows.push([...cur].sort((a,b)=>a.x-b.x));
  return rows;
}
function rowText(row:TextItem[]){return row.map(i=>i.str).join(' ').replace(/\s+/g,' ').trim();}
function avgH(row:TextItem[]){return row.length?row.reduce((a,i)=>a+i.height,0)/row.length:0;}
function median(nums:number[]){if(!nums.length)return 0;const s=[...nums].sort((a,b)=>a-b);const m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2;}
function isHeading(text:string,fs:number,base:number){
  const t=text.trim();
  if(!t||t.length>100||t.length<2||/^\d+$/.test(t)) return false;
  return /^(chapter|unit|module|section|part|lesson|topic|week|day)\s*\d*/i.test(t)||/^\d+(\.\d+)?\s+[A-Z]/.test(t)||(/^[A-Z][A-Z\s\d&\-\/:']{3,60}$/.test(t)&&t.length<65&&fs>base*1.1)||/^#{1,3}\s/.test(text);
}
function extractStructure(pages:TextItem[][]): ParsedSection[]{
  const sections:ParsedSection[]=[];
  let cur:ParsedSection|null=null;
  const allRows=pages.flatMap(groupRows);
  const base=median(allRows.map(avgH).filter(f=>f>0))||10;
  const seen=new Set<string>();

  for(const page of pages){
    for(const row of groupRows(page)){
      const text=rowText(row); if(!text||text.length<2) continue;
      const fs=avgH(row);
      if(isHeading(text,fs,base)){
        const h=text.replace(/^#+\s*/,'').trim();
        if(h&&!seen.has(h.toLowerCase())){seen.add(h.toLowerCase());cur={title:h,topics:[]};sections.push(cur);}
        continue;
      }
      if(!cur){cur={title:'Extracted Topics',topics:[]};sections.push(cur);}
      const cleaned=text.replace(/^[-•*‣◦→›>#\s]+/,'').replace(/^\d+[.)]\s*/,'').trim();
      if(cleaned.length>2&&cleaned.length<250&&!cur.topics.some(t=>t.slice(0,30)===cleaned.slice(0,30))) cur.topics.push(cleaned);
    }
  }
  const result=sections.filter(s=>s.topics.length>0).map(s=>({...s,topics:s.topics.slice(0,80)})).slice(0,40);
  if(!result.length){
    const flat=allRows.map(rowText).filter(t=>t.length>4&&t.length<200).slice(0,50);
    return flat.length?[{title:'Extracted Content',topics:flat}]:[];
  }
  return result;
}
