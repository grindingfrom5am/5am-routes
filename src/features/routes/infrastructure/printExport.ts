import type { Design } from "../ui/Poster";
import { samples, themes } from "../domain/catalog";
import { renderRoute } from "./renderRoute";
import { localMap } from "./localMap";

export const PRINT_WIDTH = 5400, PRINT_HEIGHT = 7200, PRINT_DPI = 300;
const scale = PRINT_WIDTH / 420;
const enc = new TextEncoder();
function ascii(s: string) { return enc.encode(s); }

// PDF dimensions are 18 x 24 inches at 72 points/inch. The embedded image
// measures 5400 x 7200 pixels, so effective resolution is exactly 300 PPI.
export function pdfFromJpeg(jpeg: Uint8Array) {
  const chunks: Uint8Array[] = [];
  let size=0;
  const offsets=[0];
  const push=(v: Uint8Array)=>{chunks.push(v);size+=v.length;};
  const add=(n:number,body:string,stream?:Uint8Array)=>{
    offsets[n]=size;push(ascii(n+" 0 obj\n"+body+"\n"));
    if(stream){push(ascii("stream\n"));push(stream);push(ascii("\nendstream\n"));}
    push(ascii("endobj\n"));
  };
  push(ascii("%PDF-1.4\n"));
  add(1,"<< /Type /Catalog /Pages 2 0 R >>");
  add(2,"<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  add(3,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1296 1728] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>");
  add(4,"<< /Type /XObject /Subtype /Image /Width 5400 /Height 7200 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpeg.length+" >>",jpeg);
  const paint=ascii("q 1296 0 0 1728 0 0 cm /Im0 Do Q");
  add(5,"<< /Length "+paint.length+" >>",paint);
  const start=size;
  push(ascii("xref\n0 6\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n"));
  return new Blob(chunks,{type:"application/pdf"});
}

// Put physical resolution into the PNG pHYs chunk (pixels per metre).
export async function pngWithPrintDpi(blob: Blob) {
  const input=new Uint8Array(await blob.arrayBuffer()), view=new DataView(input.buffer);
  const data=new Uint8Array(21), dv=new DataView(data.buffer);
  dv.setUint32(0,9); data.set(ascii("pHYs"),4);
  dv.setUint32(8,Math.round(PRINT_DPI/0.0254)); dv.setUint32(12,Math.round(PRINT_DPI/0.0254));data[16]=1;
  let crc=0xffffffff;
  for(const b of data.subarray(4,17)){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  dv.setUint32(17,(crc^0xffffffff)>>>0);
  const chunks:Uint8Array[]=[input.subarray(0,8)];
  for(let offset=8;offset<input.length;){
    const length=view.getUint32(offset), end=offset+length+12;
    if(end>input.length)throw new Error("Invalid PNG");
    const type=String.fromCharCode(...input.subarray(offset+4,offset+8));
    if(type!=="pHYs")chunks.push(input.subarray(offset,end));
    if(type==="IHDR")chunks.push(data);
    offset=end;
  }
  return new Blob(chunks,{type:"image/png"});
}

async function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Export failed")),type,quality));
}
export async function createPrint(design: Design, format: number) {
  const track=design.race>=0?samples[design.race].track:design.track;
  if(!track)throw new Error("Route is missing");
  const width=Math.round(368*scale), height=Math.round(400*scale);
  // The bundled courses contain vector geometry, not preview image upscales.
  let map:Blob;
  try { map=await renderRoute(track,design.theme,width); }
  catch(error) { const fallback=localMap(track,design.theme,width);if(!fallback)throw error;map=await fallback; }
  const bitmap=await createImageBitmap(map);
  const canvas=document.createElement("canvas");canvas.width=PRINT_WIDTH;canvas.height=PRINT_HEIGHT;
  const ctx=canvas.getContext("2d");if(!ctx){bitmap.close();throw new Error("Print canvas unavailable");}
  const [paper,ink]=themes[design.theme];
  ctx.fillStyle=paper;ctx.fillRect(0,0,PRINT_WIDTH,PRINT_HEIGHT);
  ctx.drawImage(bitmap,Math.round(26*scale),Math.round(26*scale),width,height);bitmap.close();
  await document.fonts.ready;
  if(!document.fonts.check('800 38px "Inter Tight"')||!document.fonts.check('400 10px "IBM Plex Sans"'))throw new Error("Poster fonts are not ready; retry export.");
  ctx.scale(scale,scale);ctx.fillStyle=ink;ctx.strokeStyle=ink;
  const text=(value:string,x:number,y:number,font:string,maxWidth:number)=>{
    ctx.font=font;ctx.fillText(value.toUpperCase(),x,y,maxWidth);
  };
  const d=design.details;
  text(d.title,26,466,`800 ${Math.min(38,540/Math.max(d.title.length,1))}px "Inter Tight",sans-serif`,368);
  ctx.letterSpacing="1.2px";text(d.location,27,487,'400 10px "IBM Plex Sans",sans-serif',367);
  ctx.letterSpacing="0px";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(26,502);ctx.lineTo(394,502);ctx.stroke();
  [d.distance,d.time,d.elevation].forEach((v,i)=>{
    const x=[26,161,304][i];
    ctx.letterSpacing="1px";text(["DISTANCE","FINISH TIME","ELEVATION"][i],x,519,'400 8px "IBM Plex Sans",sans-serif',90);
    ctx.letterSpacing="0px";text(v,x,539,`600 ${Math.min(15,145/Math.max(1,v.length))}px "IBM Plex Sans",sans-serif`,90);
  });
  try {
    if(format===0)return pdfFromJpeg(new Uint8Array(await (await canvasBlob(canvas,"image/jpeg",.98)).arrayBuffer()));
    return await pngWithPrintDpi(await canvasBlob(canvas,"image/png"));
  }finally{canvas.width=0;canvas.height=0;}
}
