import { readFile, writeFile } from 'node:fs/promises';
const dir = new URL('../documentation/', import.meta.url);
const config = JSON.parse((await readFile(new URL('artwork-deployment.json', dir), 'utf8')).replace(/^\uFEFF/, ''));
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
let cells = '', svg = '', next = 2;
function text(x,y,w,lines,size=15,bold=false) {
  const a = Array.isArray(lines) ? lines : [lines];
  svg += `<text x="${x+w/2}" y="${y}" text-anchor="middle" font-family="Arial" font-size="${size}"${bold?' font-weight="bold"':''}>${a.map((l,i)=>`<tspan x="${x+w/2}" dy="${i?size+5:0}">${esc(l)}</tspan>`).join('')}</text>`;
  const value = a.map(esc).join('&lt;br&gt;');
  cells += `<mxCell id="d${next++}" value="${value}" style="text;html=1;align=center;verticalAlign=top;whiteSpace=wrap;fontFamily=Arial;fontSize=${size};${bold?'fontStyle=1;':''}" vertex="1" parent="1"><mxGeometry x="${x}" y="${y-size}" width="${w}" height="${a.length*(size+5)+5}" as="geometry"/></mxCell>`;
}
function path(points,dash=false) {
  svg += `<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="black" stroke-width="1.3"${dash?' stroke-dasharray="5 4"':''}/>`;
  cells += `<mxCell id="d${next++}" style="endArrow=none;startArrow=none;rounded=0;${dash?'dashed=1;':''}" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${points[0][0]}" y="${points[0][1]}" as="sourcePoint"/><mxPoint x="${points.at(-1)[0]}" y="${points.at(-1)[1]}" as="targetPoint"/><Array as="points">${points.slice(1,-1).map(p=>`<mxPoint x="${p[0]}" y="${p[1]}"/>`).join('')}</Array></mxGeometry></mxCell>`;
}
function box(x,y,w,h,node=false) {
  svg += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white" stroke="black" stroke-width="1.4"/>`;
  cells += `<mxCell id="d${next++}" style="rounded=0;fillColor=#ffffff;strokeColor=#000000;" vertex="1" parent="1"><mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/></mxCell>`;
  if(node) { path([[x,y],[x+10,y-9],[x+w+10,y-9],[x+w+10,y+h-9],[x+w,y+h]]); path([[x+w,y],[x+w+10,y-9]]); }
}
function component(x,y,w,h,lines) { box(x,y,w,h); box(x-6,y+12,12,8);box(x-6,y+28,12,8);text(x+10,y+23,w-20,lines,15); }
function iface(x,y,name,labelX=x-85,labelWidth=170) {
  svg += `<circle cx="${x}" cy="${y}" r="10" fill="white" stroke="black"/><path d="M ${x-16} ${y} A 16 16 0 0 1 ${x+16} ${y}" fill="none" stroke="black"/>`;
  cells += `<mxCell id="d${next++}" style="ellipse;fillColor=#ffffff;strokeColor=#000000;" vertex="1" parent="1"><mxGeometry x="${x-10}" y="${y-10}" width="20" height="20" as="geometry"/></mxCell><mxCell id="d${next++}" style="shape=partialRectangle;top=0;bottom=0;left=0;right=0;fillColor=none;" vertex="1" parent="1"><mxGeometry x="${x-16}" y="${y-16}" width="32" height="16" as="geometry"/></mxCell>`;
  // Socket remains a native editable arc in draw.io, separate from the provided interface circle.
  cells += `<mxCell id="d${next++}" style="shape=mxgraph.basic.arc;startAngle=0.75;endAngle=0.25;fillColor=none;strokeColor=#000000;" vertex="1" parent="1"><mxGeometry x="${x-16}" y="${y-16}" width="32" height="32" as="geometry"/></mxCell>`;
  text(labelX,y+33,labelWidth,name,15,true);
}
box(32,20,718,105,true);text(40,47,700,'«device» GitHub Pages',16,true);
component(70,65,645,43,['gudalex61.github.io/cultural-influence-frontend/']);
box(25,190,310,175,true);text(35,218,290,['«device» Samsung Galaxy S25 Ultra',`IP ${config.phoneIp}`],15,true);
component(50,280,260,55,['Google Chrome · React / PWA']);
box(385,190,365,760,true);text(395,218,345,['«device» HONOR PN-WXX', `Windows · IP ${config.ip}`],15,true);
component(410,280,315,55,['Google Chrome · React / PWA']);
component(410,410,315,65,['Node.js · HTTPS :3000','React и реверс-прокси']);
component(410,610,315,47,['NestJS :3002']);
component(440,730,270,47,['PostgreSQL :5455']);
component(440,800,270,47,['Redis :6379']);
component(440,890,270,47,['MinIO :9000']);
path([[70,87],[12,87],[12,306],[50,306]],true);text(35,165,135,'HTTPS 443',14);
path([[715,87],[780,87],[780,306],[725,306]],true);text(575,165,140,'HTTPS 443',14);
path([[565,335],[565,410]]);text(575,377,145,'HTTPS :3000',14);
path([[310,310],[355,310],[355,440],[410,440]]);text(155,397,185,'HTTPS :3000',14);
path([[565,475],[565,525]]);path([[565,551],[565,610]]);
iface(565,541,'REST API · HTTP',585,150);
path([[725,633],[738,633],[738,753],[710,753]]);text(520,706,150,'TCP :5455',13);
path([[725,645],[745,645],[745,823],[710,823]]);text(520,788,150,'TCP :6379',13);
path([[410,450],[350,450],[350,850]]);path([[410,642],[370,642],[370,850],[350,850]]);
path([[350,876],[350,913],[440,913]]);iface(350,866,'S3 API · HTTP',185,150);
cells = cells.replace(/<mxCell[^>]*style="shape=partialRectangle;[^"]*"[^>]*>[\s\S]*?<\/mxCell>/g, '');
const graph = `<diagram id="deployment-lr7" name="Развёртывание"><mxGraphModel dx="794" dy="1123" grid="0" guides="1" page="1" pageScale="1" pageWidth="794" pageHeight="1123" background="#ffffff"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells}</root></mxGraphModel></diagram>`;
const file = new URL('Культурный_след_ЛР7.drawio',dir);
const master = await readFile(file,'utf8');
await writeFile(file, master.includes('id="deployment-lr7"') ? master.replace(/<diagram id="deployment-lr7"[\s\S]*?<\/diagram>/,graph) : master.replace('</mxfile>',graph+'</mxfile>'));
await writeFile(new URL('Культурный_след_развёртывание.svg',dir), `<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123" viewBox="0 0 794 1123"><rect width="794" height="1123" fill="white"/>${svg}</svg>`);
console.log(`Диаграмма: ${config.ip} / ${config.phoneIp}`);
