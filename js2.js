/* ---------- tiện ích ---------- */
function esc(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function down(){main.scrollTop=main.scrollHeight;}
function toast(t){var e=$("toast");e.textContent=t;e.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(function(){e.style.display="none";},4000);}
function inline(t){return t.replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*?)\*/g,"$1<i>$2</i>");}
function md(src){
  var blocks=[];
  var s=src.replace(/```\w*\n?([\s\S]*?)(```|$)/g,function(_,c){blocks.push(c);return "\u0000"+(blocks.length-1)+"\u0000";});
  var out=[],list=null;
  function close(){if(list){out.push("</"+list+">");list=null;}}
  esc(s).split("\n").forEach(function(ln){
    var m;
    if(/^\u0000\d+\u0000$/.test(ln.trim())){close();out.push(ln.trim());}
    else if((m=ln.match(/^\s*[-*•]\s+(.*)/))){if(list!=="ul"){close();out.push("<ul>");list="ul";}out.push("<li>"+inline(m[1])+"</li>");}
    else if((m=ln.match(/^\s*\d+[.)]\s+(.*)/))){if(list!=="ol"){close();out.push("<ol>");list="ol";}out.push("<li>"+inline(m[1])+"</li>");}
    else if((m=ln.match(/^#{1,4}\s+(.*)/))){close();out.push("<h4>"+inline(m[1])+"</h4>");}
    else if(ln.trim()===""){close();}
    else{close();out.push("<p>"+inline(ln)+"</p>");}
  });
  close();
  return out.join("").replace(/\u0000(\d+)\u0000/g,function(_,i){return "<pre><code>"+esc(blocks[i])+"</code></pre>";});
}
function avatarEl(cls,id){
  var k=id||charId,c=(mode==="a"||id)?CH[k]:null;
  function fb(){var e=document.createElement("div");e.className="av "+(cls||"");e.textContent=c?c.n[0]:"D";e.style.background=c?c.c:"#4a76e0";return e;}
  if(!c){var di=document.createElement("img");di.className="av "+(cls||"");di.src=AV.derick||"derick.png";di.alt="Derick";di.onerror=function(){di.replaceWith(fb());};return di;}
  var im=document.createElement("img");im.className="av "+(cls||"");im.src=AV[k]||(k+".png");im.alt=c.n;im.onerror=function(){im.replaceWith(fb());};return im;
}

/* ---------- lưu trữ & lịch sử ---------- */
function save(){
  chats.sort(function(a,b){return b.updated-a.updated;});
  chats=chats.slice(0,50);
  var copy=chats.map(function(c){return {id:c.id,title:c.title,updated:c.updated,m:c.m,ch:c.ch,hm:c.hm,messages:c.messages.map(function(m){return {role:m.role,content:storable(m.content),ui:m.ui?{text:m.ui.text,files:m.ui.files}:undefined};})};});
  try{localStorage.setItem("miku_chats",JSON.stringify(copy));}catch(e){}
  renderHist();
}
function storable(c){
  if(typeof c==="string")return c;
  return c.map(function(b){return b.type==="text"?b:{type:"text",text:"[Tệp đính kèm không được lưu lại]"};});
}
function renderHist(){
  var h=$("hist");h.textContent="";var q=($("q").value||"").toLowerCase();
  var L=chats.filter(function(c){return (c.m||"d")===mode&&c.title.toLowerCase().indexOf(q)>=0;});
  if(!L.length){var e=document.createElement("div");e.className="empty";e.textContent="—";h.appendChild(e);return;}
  L.forEach(function(c){
    var d=document.createElement("div");d.className="h"+(cur&&cur.id===c.id?" on":"");
    var sp=document.createElement("span");sp.textContent=c.title;
    var x=document.createElement("button");x.textContent="×";x.title="Xóa";
    x.onclick=function(ev){ev.stopPropagation();askDelete(c);};
 d.onclick=function(){if(busy)return;cur=c;mode=c.m||"d";if(c.ch)charId=c.ch;applyUI();renderChat();renderHist();closeSide();};
    var ed=document.createElement("button");ed.textContent="✎";ed.title="Đổi tên / Rename";
    ed.onclick=function(ev){
      ev.stopPropagation();
      var ip=document.createElement("input");ip.className="ren";ip.value=c.title;ip.maxLength=60;
      var fin=false;
      function end(ok){if(fin)return;fin=true;var v=ip.value.trim();if(ok&&v)c.title=v;save();}
      ip.onkeydown=function(e){if(e.key==="Enter")end(true);else if(e.key==="Escape")end(false);};
      ip.onblur=function(){end(true);};ip.onclick=function(e){e.stopPropagation();};
      d.replaceChild(ip,sp);ip.focus();ip.select();
    };
    d.ondblclick=function(){ed.onclick({stopPropagation:function(){}});};
    d.appendChild(sp);d.appendChild(ed);d.appendChild(x);h.appendChild(d);
  });
}

/* ---------- xác nhận xóa ---------- */
var delTarget=null;
function askDelete(c){
  if(busy){toast("Hãy đợi "+(mode==="a"?CH[charId].n:"Derick")+" trả lời xong rồi hãy xóa nhé.");return;}
  delTarget=c;
  $("mtext").textContent="Cuộc chat \u201C"+c.title+"\u201D sẽ bị xóa vĩnh viễn và không thể khôi phục.";
  $("modal").classList.add("show");
  $("mcancel").focus();
}
function closeModal(){$("modal").classList.remove("show");delTarget=null;}
$("mcancel").onclick=closeModal;
$("modal").onclick=function(e){if(e.target===this)closeModal();};
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeModal();});
$("mok").onclick=function(){
  var c=delTarget;if(!c)return;
  chats=chats.filter(function(k){return k.id!==c.id;});
  if(cur&&cur.id===c.id){cur=null;renderChat();}
  closeModal();save();toast("Đã xóa cuộc chat.");
};

/* ---------- hiển thị tin nhắn ---------- */
function addUser(ui){
  var line=document.createElement("div");line.className="line me";
  var m=document.createElement("div");m.className="msg";
  if(ui.files&&ui.files.length){
    var a=document.createElement("div");a.className="att";
    ui.files.forEach(function(f,i){
      if(ui.thumbs&&ui.thumbs[i]){var im=document.createElement("img");im.src=ui.thumbs[i];a.appendChild(im);}
      else{var c=document.createElement("span");c.className="fchip";c.textContent="📎 "+f;a.appendChild(c);}
    });
    m.appendChild(a);
  }
  if(ui.text)m.appendChild(document.createTextNode(ui.text));
  line.appendChild(m);log.appendChild(line);down();
}
function setAI(st,text,typing){
  if(typing){st.innerHTML='<div class="msg md">'+typing+'</div>';return;}
  var parts=mode==="a"?text.split(/\n{2,}/).filter(function(x){return x.trim();}):[text];
  st.innerHTML=parts.map(function(x){return '<div class="msg md">'+md(x)+'</div>';}).join("");
}
function addAI(text,typing){
  var line=document.createElement("div");line.className="line ai";
  line.appendChild(avatarEl("sm"));
  var st=document.createElement("div");st.className="stack";
  line.appendChild(st);log.appendChild(line);setAI(st,text,typing);down();return st;
}
var TYPING='<span class="status"><span class="typing"><i></i><i></i><i></i></span></span>';
function hero(){
  log.textContent="";
  var h=document.createElement("div");h.className="hero";
  h.appendChild(avatarEl());
  var t=document.createElement("h2"),by=null;
  if(mode==="a"){var q=CH[charId].q;t.textContent="“"+(lang==="vi"?q.vi:q.en)+"”";by=document.createElement("p");by.textContent="— "+CH[charId].n;}else t.textContent="what u want";
  h.appendChild(t);if(by)h.appendChild(by);if(mode==="a"){var hp=document.createElement("p");hp.textContent=tr("tapname").replace("{n}",CH[charId].n);h.appendChild(hp);}
  if(mode==="a"){var cp=document.createElement("div"),b=document.createElement("button");cp.className="chips";b.className="chip";b.textContent=CH[charId].n;b.onclick=function(){wantHm=true;inp.value=CH[charId].n;send();};cp.appendChild(b);h.appendChild(cp);}
  log.appendChild(h);
}
function renderChat(){
  log.textContent="";
  if(!cur||!cur.messages.length){hero();return;}
  cur.messages.forEach(function(m){
    if(m.role==="user")addUser(m.ui);else addAI(m.content);
  });
  down();
}

/* ---------- tệp đính kèm ---------- */
function b64(f){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(String(r.result).split(",")[1]);};r.onerror=no;r.readAsDataURL(f);});}
function readImage(f){
  return new Promise(function(ok,no){
    var url=URL.createObjectURL(f),im=new Image();
    im.onload=function(){
      function scale(max,q){var k=Math.min(1,max/Math.max(im.width,im.height));var c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);var g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);return c.toDataURL("image/jpeg",q);}
      var big=scale(1600,.85),small=scale(140,.7);URL.revokeObjectURL(url);
      ok({name:f.name,kind:"image",thumb:small,block:{type:"image",source:{type:"base64",media_type:"image/jpeg",data:big.split(",")[1]}}});
    };
    im.onerror=function(){URL.revokeObjectURL(url);no(new Error("Không đọc được ảnh "+f.name));};
    im.src=url;
  });
}
function loadMammoth(){
  return new Promise(function(ok,no){
    if(window.mammoth)return ok();
    var s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js";
    s.onload=ok;s.onerror=function(){no(new Error("Không tải được bộ đọc Word"));};document.head.appendChild(s);
  });
}
async function addFiles(files){
  for(var i=0;i<files.length;i++){
    var f=files[i];
    if(pending.length>=5){toast("Tối đa 5 tệp mỗi tin nhắn.");break;}
    try{
      if(f.type.indexOf("image/")===0)pending.push(await readImage(f));
      else if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){
        if(f.size>2.5*1024*1024)throw new Error("PDF quá lớn (tối đa 2.5 MB).");
        pending.push({name:f.name,kind:"pdf",block:{type:"document",source:{type:"base64",media_type:"application/pdf",data:await b64(f)}}});
      }
      else if(/\.docx$/i.test(f.name)){
        await loadMammoth();
        var r=await window.mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()});
        pending.push({name:f.name,kind:"text",text:r.value.slice(0,30000)});
      }
      else if(/\.(txt|md|csv|json)$/i.test(f.name)||f.type.indexOf("text/")===0)pending.push({name:f.name,kind:"text",text:(await f.text()).slice(0,30000)});
      else throw new Error("Chưa hỗ trợ "+f.name+". Hãy dùng ảnh, .docx, .pdf hoặc .txt.");
    }catch(e){toast(e.message||"Không đọc được tệp.");}
  }
  renderPending();
}
function renderPending(){
  var p=$("pend");p.textContent="";
  pending.forEach(function(it,i){
    var d=document.createElement("div");d.className="pi";
    if(it.thumb){var im=document.createElement("img");im.src=it.thumb;d.appendChild(im);}
    var n=document.createElement("span");n.textContent=(it.thumb?"":"📎 ")+it.name;d.appendChild(n);
    var x=document.createElement("button");x.textContent="×";x.onclick=function(){pending.splice(i,1);renderPending();};
    d.appendChild(x);p.appendChild(d);
  });
}

/* ---------- gửi & nhận (streaming) ---------- */
function payloadMessages(){
  var sliced=cur.messages.slice(-8);
  var lastUsers=[];
  sliced.forEach(function(m,i){if(m.role==="user")lastUsers.push(i);});
  var keep=lastUsers.slice(-2);
  return sliced.map(function(m,i){
    var c=m.content;
    if(Array.isArray(c)&&keep.indexOf(i)<0)c=storable(c);
    return {role:m.role,content:c};
  });
}
async function readStream(resp,onText,onStatus){
  if(!resp.ok){
    var msg="Lỗi máy chủ ("+resp.status+")";
    try{var j=await resp.json();if(j&&j.error)msg=j.error+(j.detail?": "+j.detail:"");}catch(e){}
    throw new Error(msg);
  }
  var reader=resp.body.getReader(),dec=new TextDecoder(),buf="";if(ctrl)ctrl.rd=reader;
  while(true){
    var rd=await reader.read();if(rd.done)break;
    buf+=dec.decode(rd.value,{stream:true});
    var parts=buf.split("\n\n");buf=parts.pop();
    for(var i=0;i<parts.length;i++){
      var line=parts[i].split("\n").filter(function(l){return l.indexOf("data:")===0;})[0];
      if(!line)continue;
      var ev;try{ev=JSON.parse(line.slice(5));}catch(e){continue;}
      if(ev.type==="content_block_start"&&ev.content_block){
        if(ev.content_block.type==="server_tool_use")onStatus("Đang tìm trên web...");
        else if(ev.content_block.type==="text")onText("",true);
      }else if(ev.type==="content_block_delta"&&ev.delta&&ev.delta.type==="text_delta")onText(ev.delta.text,false);
      else if(ev.type==="error")throw new Error((ev.error&&ev.error.message)||"Lỗi");
    }
  }
}
function setBusy(b){
  busy=b;sendBtn.innerHTML=b?ICON_STOP:ICON_SEND;sendBtn.disabled=false;
}
async function send(){
  if(busy){if(ctrl)ctrl.abort();return;}
  var text=inp.value.trim();
  if(!text&&!pending.length)return;
  if(!text)text="Hãy xem tệp mình gửi và tóm tắt giúp mình.";
  var h=log.querySelector(".hero");if(h)h.remove();

  var files=pending.slice();pending=[];renderPending();
  var media=files.filter(function(f){return f.block;}).map(function(f){return f.block;});
  var docs=files.filter(function(f){return f.kind==="text";}).map(function(f){return "[Nội dung tệp "+f.name+"]\n"+f.text+"\n[Hết tệp]";}).join("\n\n");
  var full=(docs?docs+"\n\n":"")+text;
  var content=media.length?media.concat([{type:"text",text:full}]):full;
  var ui={text:text,files:files.map(function(f){return f.name;}),thumbs:files.map(function(f){return f.thumb||null;})};

  if(!cur){cur={id:Date.now().toString(36),title:text.slice(0,40),updated:Date.now(),m:mode,ch:charId,hm:(wantHm||text.trim().toLowerCase()===CH[charId].n.toLowerCase()),messages:[]};wantHm=false;chats.unshift(cur);}
  cur.messages.push({role:"user",content:content,ui:ui});
  inp.value="";inp.style.height="auto";
  addUser(ui);
  var bubble=addAI("",TYPING),got="",status="";
  setBusy(true);ctrl={stopped:false,rd:null,abort:function(){ctrl.stopped=true;try{if(ctrl.rd)ctrl.rd.cancel();}catch(e){}}};
  var raf=0;
  function paint(){raf=0;if(got)setAI(bubble,got);else setAI(bubble,"",status?'<span class="status">🔎 '+esc(status)+'</span>':TYPING);down();}
  function queue(){if(!raf)raf=requestAnimationFrame(paint);}
  try{
    var r=await callAI(JSON.stringify({messages:payloadMessages(),web:webOn,system:sysPrompt()}));
    if(!r.ok){
      var d={};try{d=await r.json();}catch(e){}
      if(r.status===404)throw new Error("Trang này chưa có máy chủ chatbot. Hãy mở bản chạy trên Vercel.");
      if(r.status===413)throw new Error("Tệp đính kèm quá lớn, hãy thử ít tệp hoặc tệp nhỏ hơn.");
      throw new Error(d.error==="Upstream error"?"Máy chủ AI báo lỗi ("+d.status+"). "+(d.detail||""):(d.error||"Lỗi máy chủ"));
    }
    await readStream(r,function(t,newBlock){
      if(newBlock){if(got)got+="\n\n";}else got+=t;status="";queue();
    },function(s){status=s;queue();});
  }catch(e){
    if(e.name!=="AbortError"&&!got)got="Xin lỗi, "+(e.message||"có lỗi xảy ra")+"";
  }
  cancelAnimationFrame(raf);paint();
  if(got){cur.messages.push({role:"assistant",content:got});}
  else{cur.messages.pop();if(!cur.messages.length){chats=chats.filter(function(k){return k!==cur;});cur=null;}}
  if(cur)cur.updated=Date.now();
  save();
  setBusy(false);ctrl=null;inp.focus();
}

/* ---------- sự kiện ---------- */
function closeSide(){if(window.innerWidth<=800){side.classList.remove("open");scrim.classList.remove("show");}}
$("menu").onclick=function(){
  if(window.innerWidth<=800){side.classList.toggle("open");scrim.classList.toggle("show");}
  else side.classList.toggle("hide");
};
scrim.onclick=closeSide;
$("newChat").onclick=function(){if(busy)return;cur=null;renderChat();renderHist();closeSide();};
$("attach").onclick=function(){$("file").click();};
$("file").onchange=function(e){addFiles(Array.from(e.target.files));e.target.value="";};
$("web").onclick=function(){webOn=!webOn;this.classList.toggle("on",webOn);toast(webOn?"Miku được phép tìm trên web.":"Đã tắt tìm web, Miku trả lời nhanh hơn.");};
sendBtn.onclick=send;
inp.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.shiftKey&&window.innerWidth>800){e.preventDefault();send();}});
inp.addEventListener("input",function(){inp.style.height="auto";inp.style.height=Math.min(inp.scrollHeight,160)+"px";});
inp.addEventListener("paste",function(e){var fs=Array.from((e.clipboardData&&e.clipboardData.files)||[]);if(fs.length){e.preventDefault();addFiles(fs);}});
document.addEventListener("dragover",function(e){e.preventDefault();});
document.addEventListener("drop",function(e){e.preventDefault();if(e.dataTransfer&&e.dataTransfer.files.length)addFiles(Array.from(e.dataTransfer.files));});

applyUI();renderHist();renderChat();
