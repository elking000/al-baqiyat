var SHEET_ID = "1lm-t74RuBaR7q3-9-yF74LhaYRlByr0oywvaPQ9B1Gk";
async function lookupName_(slug){
  var tq=encodeURIComponent("select B where A = '"+slug+"'");
  var url="https://docs.google.com/spreadsheets/d/"+SHEET_ID+"/gviz/tq?tqx=out:json&headers=1&tq="+tq;
  try{
    var r=await fetch(url);var txt=await r.text();
    var d=JSON.parse(txt.slice(txt.indexOf("{"),txt.lastIndexOf("}")+1));
    var rows=(d.table&&d.table.rows)||[];
    if(rows.length&&rows[0].c&&rows[0].c[0]&&rows[0].c[0].v) return String(rows[0].c[0].v);
  }catch(e){}
  return "";
}
export async function onRequest(context){
  var slug=String(new URL(context.request.url).searchParams.get("page")||"").replace(/[\s"'<>&#?]/g,"").slice(0,80);
  var name="";
  if(slug){try{name=await lookupName_(slug);}catch(e){name="";}}
  var ICON_OVERRIDES={"ma599842":{name:"محمد عناني",photo:"https://lh3.googleusercontent.com/d/1icjfoYx-YPPVR8zlYBLlc5w8vyVZnWnG"},"go775862":{name:"جمعه البياضى",photo:"https://lh3.googleusercontent.com/d/1AAMUnM1v9KEFigQwCSq2fY0F8N3v0nN4"},"fa455820":{name:"فاطمه عبد الجواد",photo:"https://lh3.googleusercontent.com/d/1YISDQp7EZ2JYlVMrJmiapJjUvNOjRfhK"}};
  var ov=ICON_OVERRIDES[slug]||null;
  if(ov) name=ov.name;
  var startUrl=slug?"/p/"+encodeURIComponent(slug):"/";
  var appName=name||(slug?"صدقة جارية":"منصة الباقيات");
  var manifest={
    name:appName,short_name:appName,id:startUrl,start_url:startUrl,scope:"/",
    display:"standalone",background_color:"#f8f9fa",theme_color:"#0f4c3a",orientation:"portrait",
    icons:ov?[
      {src:ov.photo+"=w192-h192-c",sizes:"192x192",type:"image/jpeg",purpose:"any"},
      {src:ov.photo+"=w512-h512-c",sizes:"512x512",type:"image/jpeg",purpose:"any"}
    ]:[
      {src:"/icon-192.png",sizes:"192x192",type:"image/png"},
      {src:"/icon-512.png",sizes:"512x512",type:"image/png"}
    ]
  };
  return new Response(JSON.stringify(manifest),{headers:{"Content-Type":"application/manifest+json; charset=utf-8","Cache-Control":"public, max-age=3600"}});
}
