function makeExcel(data){
 const x={},put=(name,s)=>x[name]=fflate.strToU8('<?xml version="1.0" encoding="UTF-8"?>'+s);
 const ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',ss=ns+'spreadsheetml/2006/main';
 put('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
 function link(file,type,target){put(file,'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>')}
 link('_rels/.rels','officeDocument','xl/workbook.xml');link('xl/_rels/workbook.xml.rels','worksheet','worksheets/sheet1.xml');
 put('xl/workbook.xml','<workbook xmlns="'+ss+'" xmlns:r="'+rel+'"><sheets><sheet name="Rapat" sheetId="1" r:id="rId1"/></sheets></workbook>');
 let rows=[['Tanggal','Bagian','Subbagian','Nama rapat','Jumlah file','Folder Drive'],...data.map(o=>[o.date,o.group,o.unit,o.name,Number(o.count)||0,o.url])];
 put('xl/worksheets/sheet1.xml','<worksheet xmlns="'+ss+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>'+[16,23,44,65,15,75].map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows.map((row,j)=>'<row r="'+(j+1)+'">'+row.map((v,i)=>'<c r="'+String.fromCharCode(65+i)+(j+1)+'" '+(typeof v==='number'?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t>'+esc(v).replace(/[\x00-\x1f]/g,' ')+'</t></is>')+'</c>').join('')+'</row>').join('')+'</sheetData><autoFilter ref="A1:F'+rows.length+'"/></worksheet>');
 download(new Blob([fflate.zipSync(x)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'ARMA-Rekap-Rapat.xlsx')
}
