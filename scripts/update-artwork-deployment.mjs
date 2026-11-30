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
box(32,20,718,130,true);text(40,47,700,'«device» GitHub Pages',16,true);
component(70,65,645,64,['Статический React и PWA · HTTPS 443', 'gudalex61.github.io/cultural-influence-frontend/']);
box(25,210,310,220,true);text(35,238,290,['«device» Samsung Galaxy S25 Ultra',`IP ${config.phoneIp}`],15,true);
component(50,285,260,120,['Google Chrome · React / PWA','Pages: gudalex61.github.io/', 'cultural-influence-frontend/', `Бэкенд: https://${config.ip}:3000`]);
box(385,210,365,850,true);text(395,238,345,['«device» HONOR PN-WXX', `Windows · IP ${config.ip}`],15,true);
component(410,290,315,120,['Google Chrome · React / PWA','Pages: gudalex61.github.io/','cultural-influence-frontend/']);
component(410,475,315,85,['Node.js · HTTPS :3000','Статика React и реверс-прокси','/api → :3002    /s3 → :9000']);
component(410,655,315,70,['Бэкенд NestJS :3002','Отрывки · пользователи · сессии']);
component(465,785,245,65,['PostgreSQL :5455','Отрывки, лайки, пользователи']);
component(465,875,245,65,['Redis :6379','Сессии']);
component(465,970,245,65,['MinIO :9000','Фото и видео']);
path([[70,100],[12,100],[12,345],[50,345]],true);text(35,183,135,'HTTPS 443',14);
path([[715,100],[780,100],[780,350],[725,350]],true);text(575,183,140,'HTTPS 443',14);
path([[565,410],[565,475]]);text(575,447,145,'HTTPS :3000',14);
path([[310,365],[355,365],[355,505],[410,505]]);text(160,455,185,'HTTPS :3000',14);
path([[565,560],[565,591]]);path([[565,611],[565,617]]);path([[565,643],[565,655]]);iface(565,601,'REST API · HTTP');
path([[725,690],[738,690],[738,817],[710,817]]);text(577,765,140,'TCP :5455',13);
path([[725,705],[745,705],[745,907],[710,907]]);text(577,860,140,'TCP :6379',13);
path([[410,705],[355,705],[355,946]]);path([[410,540],[370,540],[370,946],[355,946]]);
path([[365,956],[402,956],[402,1002],[465,1002]]);iface(355,956,'S3 API · HTTP',185,160);
text(25,1086,725,['Одна локальная сеть · адреса обновить после подключения к раздаче',`Последнее измерение раздачи Samsung: ${config.measured}`],13);
cells = cells.replace(/<mxCell[^>]*style="shape=partialRectangle;[^"]*"[^>]*>[\s\S]*?<\/mxCell>/g, '');
const graph = `<diagram id="deployment-lr7" name="Развёртывание"><mxGraphModel dx="794" dy="1123" grid="0" guides="1" page="1" pageScale="1" pageWidth="794" pageHeight="1123" background="#ffffff"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells}</root></mxGraphModel></diagram>`;
const file = new URL('Культурный_след_ЛР7.drawio',dir);
const master = await readFile(file,'utf8');
await writeFile(file, master.includes('id="deployment-lr7"') ? master.replace(/<diagram id="deployment-lr7"[\s\S]*?<\/diagram>/,graph) : master.replace('</mxfile>',graph+'</mxfile>'));
await writeFile(new URL('Культурный_след_развёртывание.svg',dir), `<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123" viewBox="0 0 794 1123"><rect width="794" height="1123" fill="white"/>${svg}</svg>`);
console.log(`Диаграмма: ${config.ip} / ${config.phoneIp}`);
