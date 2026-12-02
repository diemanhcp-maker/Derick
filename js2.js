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
    im.onerror=function(){URL.revokeObjectURL(url);no(new Error("Image load failed"));};
    im.src=url;
  });
}
async function readDoc(f){
  if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){
    var data=await b64(f);
    return {name:f.name,kind:"file",thumb:"",block:{type:"document",source:{type:"base64",media_type:"application/pdf",data:data}}};
  }
  var raw=await f.text();
  var clean=raw.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim().slice(0,25000);
  return {name:f.name,kind:"file",thumb:"",block:{type:"text",text:"[File: "+f.name+"]\n"+clean}};
}
function renderPending(){
  var p=$("pend");if(!p)return;p.textContent="";
  pending.forEach(function(item,idx){
    var el=document.createElement("div");el.className="pi";
    if(item.thumb){var im=document.createElement("img");im.src=item.thumb;el.appendChild(im);}
    else{var sp=document.createElement("span");sp.textContent="📎";el.appendChild(sp);}
    var nm=document.createElement("span");nm.textContent=item.name;el.appendChild(nm);
    var rm=document.createElement("button");rm.type="button";rm.textContent="×";rm.title="Xóa tệp";
    rm.onclick=function(){pending.splice(idx,1);renderPending();};
    el.appendChild(rm);p.appendChild(el);
  });
}
async function handleFiles(fileList){
  if(!fileList||!fileList.length)return;
  for(var i=0;i<fileList.length;i++){
    if(pending.length>=6){toast("Tối đa 6 tệp mỗi tin nhắn.");break;}
    var f=fileList[i];
    if(f.size>8*1024*1024){toast("Tệp "+f.name+" vượt quá 8MB.");continue;}
    try{
      if(f.type&&f.type.indexOf("image/")===0)pending.push(await readImage(f));
      else pending.push(await readDoc(f));
    }catch(e){toast("Không đọc được tệp "+f.name+".");}
  }
  renderPending();
}

/* ---------- điều khiển giao diện & gửi tin ---------- */
function closeSide(){if(side)side.classList.remove("open");if(scrim)scrim.classList.remove("show");}
function toggleSide(){
  if(!side)return;
  if(window.innerWidth<=800){
    var open=side.classList.toggle("open");
    if(scrim)scrim.classList.toggle("show",open);
  }else{
    side.classList.toggle("hide");
  }
}
function resizeInp(){if(!inp)return;inp.style.height="auto";inp.style.height=Math.min(inp.scrollHeight,160)+"px";}
function setBusy(v){
  busy=v;
  if(sendBtn){sendBtn.innerHTML=v?ICON_STOP:ICON_SEND;sendBtn.title=v?"Dừng":"Gửi";}
  if(inp)inp.disabled=v;
}
function ensureChat(firstText){
  if(cur)return cur;
  var title=(firstText||"").trim().slice(0,40)||(mode==="a"?CH[charId].n:"Chat mới");
  cur={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),title:title,updated:Date.now(),m:mode,ch:mode==="a"?charId:undefined,hm:!!wantHm,messages:[]};
  chats.unshift(cur);return cur;
}
function buildContent(text,items){
  var blocks=[];
  (items||[]).forEach(function(it){if(it&&it.block)blocks.push(it.block);});
  if(text)blocks.push({type:"text",text:text});
  if(blocks.length===1&&blocks[0].type==="text")return blocks[0].text;
  return blocks;
}
async function send(){
  if(busy){if(ctrl)ctrl.abort();return;}
  var text=(inp?inp.value:"").trim();
  if(!text&&!pending.length)return;

  var c=ensureChat(text||(pending[0]&&pending[0].name)||"");
  if(wantHm)c.hm=true;
  wantHm=false;

  var files=pending.map(function(x){return x.name;});
  var thumbs=pending.map(function(x){return x.thumb||"";});
  var ui={text:text,files:files,thumbs:thumbs};
  var userContent=buildContent(text,pending.slice());

  if(!c.messages.length)heroRemove=true;
  if(log&&log.querySelector(".hero"))log.textContent="";

  c.messages.push({role:"user",content:userContent,ui:ui});
  addUser(ui);

  if(inp){inp.value="";resizeInp();}
  pending=[];renderPending();

  var apiMsgs=c.messages.map(function(m){return {role:m.role,content:m.content};});
  var bodyStr=JSON.stringify({system:sysPrompt(),messages:apiMsgs,web:!!webOn});

  setBusy(true);
  ctrl=new AbortController();
  var st=addAI("",TYPING);
  var reply="";

  try{
    var res=await callAI(bodyStr);
    if(!res||!res.ok){
      var errTxt="Lỗi kết nối ("+(res?res.status:"no response")+")";
      try{var ej=await res.json();if(ej&&ej.error)errTxt=ej.error+(ej.detail?": "+ej.detail:"");}catch(e){}
      setAI(st,errTxt,false);
    }else if(!res.body){
      var raw=await res.text();
      setAI(st,raw||"...",false);
    }else{
      var reader=res.body.getReader(),dec=new TextDecoder(),buf="";
      while(true){
        var chunk=await reader.read();
        if(chunk.done)break;
        buf+=dec.decode(chunk.value,{stream:true});
        var lines=buf.split("\n");
        buf=lines.pop()||"";
        for(var i=0;i<lines.length;i++){
          var ln=lines[i].trim();
          if(!ln.startsWith("data:"))continue;
          var dataStr=ln.slice(5).trim();
          if(!dataStr||dataStr==="[DONE]")continue;
          try{
            var ev=JSON.parse(dataStr);
            if(ev.type==="content_block_delta"&&ev.delta&&ev.delta.type==="text_delta"&&typeof ev.delta.text==="string"){
              reply+=ev.delta.text;
              setAI(st,reply,false);
              down();
            }else if(ev.type==="error"&&ev.error&&ev.error.message){
              reply+="\n["+ev.error.message+"]";
              setAI(st,reply,false);
            }
          }catch(e){}
        }
      }
      if(!reply.trim())setAI(st,"...",false);
    }
  }catch(e){
    if(e&&e.name==="AbortError"){
      setAI(st,reply.trim()?reply+" *(đã dừng)*":"*(đã dừng)*",false);
    }else{
      setAI(st,"Không thể kết nối tới máy chủ AI.",false);
    }
  }finally{
    setBusy(false);ctrl=null;
    if(reply.trim())c.messages.push({role:"assistant",content:reply});
    c.updated=Date.now();
    save();renderHist();down();
  }
}

/* ---------- gắn sự kiện ---------- */
if($("newChat"))$("newChat").onclick=function(){if(busy)return;cur=null;wantHm=false;applyUI();renderChat();renderHist();closeSide();};
if($("menu"))$("menu").onclick=function(e){e.stopPropagation();toggleSide();};
if(scrim)scrim.onclick=closeSide;
if($("web"))$("web").onclick=function(){webOn=!webOn;$("web").classList.toggle("on",webOn);};
if($("attach")&&$("file"))$("attach").onclick=function(){if(!busy)$("file").click();};
if($("file"))$("file").onchange=function(){handleFiles(this.files);this.value="";};
if(sendBtn)sendBtn.onclick=send;
if(inp){
  inp.oninput=resizeInp;
  inp.onkeydown=function(e){
    if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}
  };
}
if(main){
  main.addEventListener("dragover",function(e){e.preventDefault();});
  main.addEventListener("drop",function(e){e.preventDefault();if(!busy&&e.dataTransfer&&e.dataTransfer.files)handleFiles(e.dataTransfer.files);});
}

/* khởi tạo lần đầu */
applyUI();
renderChat();
renderHist();
resizeInp();
