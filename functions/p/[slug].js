var SHEET_ID = "1lm-t74RuBaR7q3-9-yF74LhaYRlByr0oywvaPQ9B1Gk";
function escHtml_(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function fixDrive_(url){var u=String(url||"");var m=u.match(/\/d\/([a-zA-Z0-9_-]+)/)||u.match(/id=([a-zA-Z0-9_-]+)/);return m&&m[1]?"https://lh3.googleusercontent.com/d/"+m[1]:u;}
async function lookupPerson_(slug){
  var tq=encodeURIComponent("select B, D where A = '"+slug+"'");
  var url="https://docs.google.com/spreadsheets/d/"+SHEET_ID+"/gviz/tq?tqx=out:json&headers=1&tq="+tq;
  try{
    var r=await fetch(url);var txt=await r.text();
    var d=JSON.parse(txt.slice(txt.indexOf("{"),txt.lastIndexOf("}")+1));
    var rows=(d.table&&d.table.rows)||[];
    if(rows.length&&rows[0].c&&rows[0].c[0]&&rows[0].c[0].v){
      return {name:String(rows[0].c[0].v),photo:fixDrive_(rows[0].c[1]&&rows[0].c[1].v?String(rows[0].c[1].v):"")};
    }
  }catch(e){}
  return null;
}
export async function onRequest(context){
  var slug=String(context.params.slug||"").replace(/[\s"'<>&#?\/]/g,"").slice(0,80);
  if(!slug) return Response.redirect(new URL("/",context.request.url),302);
  try{
    var base=new URL(context.request.url).origin;
    var results=await Promise.all([
      fetch(base+"/index.html").then(function(r){return r.text();}),
      lookupPerson_(slug)
    ]);
    var html=results[0];var person=results[1];
    var name=person&&person.name?person.name:"";
    html=html.replace('<link rel="manifest" href="/manifest.json">','<link rel="manifest" href="/api/manifest?page='+encodeURIComponent(slug)+'">');
    var ICON_OVERRIDES={"ma599842":{name:"محمد عناني",photo:"https://lh3.googleusercontent.com/d/1icjfoYx-YPPVR8zlYBLlc5w8vyVZnWnG"},"go775862":{name:"جمعه البياضى",photo:"https://lh3.googleusercontent.com/d/1AAMUnM1v9KEFigQwCSq2fY0F8N3v0nN4"},"fa455820":{name:"فاطمه عبد الجواد",photo:"https://lh3.googleusercontent.com/d/1YISDQp7EZ2JYlVMrJmiapJjUvNOjRfhK"}};
    var ov=ICON_OVERRIDES[slug]||null;
    if(ov){name=ov.name;html=html.replace('<link rel="apple-touch-icon" sizes="180x180" href="/icon-180.png">','<link rel="apple-touch-icon" sizes="180x180" href="'+ov.photo+'=w180-h180-c">');}
    if(name){html=html.replace('<meta name="apple-mobile-web-app-title" content="الباقيات">','<meta name="apple-mobile-web-app-title" content="'+escHtml_(name)+'">');}
    var ogTitle=name?"صدقة جارية لروح "+name+" | الباقيات":"الباقيات | صدقة جارية وأثر باقٍ";
    var og='<meta property="og:title" content="'+escHtml_(ogTitle)+'">'+'<meta property="og:description" content="صفحة صدقة جارية: مصحف كامل، إذاعة قرآن، سبحة وأدعية، ودفتر عزاء — ادعُ له بالرحمة وشارك الأجر.">'+'<meta property="og:type" content="website">'+'<meta property="og:url" content="https://al-baqiyat.site/p/'+encodeURIComponent(slug)+'">';
    if(person&&person.photo){og+='<meta property="og:image" content="'+escHtml_(person.photo)+'">';}
    html=html.replace("</head>",og+"\n</head>");
    return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"public, max-age=60, stale-while-revalidate=600"}});
  }catch(e){
    return Response.redirect(new URL("/?page="+encodeURIComponent(slug),context.request.url),302);
  }
}
